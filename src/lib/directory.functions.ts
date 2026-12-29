import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireActiveAccount } from '@/lib/active-account-middleware'
import { MAIL_DOMAINS, isMailCriptyAddress } from '@/lib/site-edition'
import { resetOrigin } from '@/lib/reset-origin'

/**
 * Verifica disponibilità di un nome utente.
 * La funzione di database non è più richiamabile dal browser: risponde solo
 * questo endpoint, che restituisce esclusivamente sì/no.
 */
export const checkHandleAvailable = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) =>
    z
      .object({
        handle: z.string().trim().toLowerCase().min(1).max(32),
        domain: z
          .string()
          .trim()
          .toLowerCase()
          .max(255)
          .regex(/^@[a-z0-9.-]+\.[a-z]{2,}$/)
          .optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const defaultDomain = '@mailcripty.com'
    const domain = data.domain ?? defaultDomain

    if (MAIL_DOMAINS.some((d) => d === domain)) {
      const { data: available, error } = await supabaseAdmin.rpc('check_mail_handle_available' as never, {
        _handle: data.handle,
        _domain: domain.slice(1),
      } as never)
      if (error) return { ok: false as const, available: false }
      return { ok: true as const, available: Boolean(available) }
    }

    // I domini aziendali rispondono solo ai membri dell'azienda (checkCompanyHandleAvailable).
    return { ok: false as const, available: false }
  })

/**
 * Disponibilità di un indirizzo su un dominio aziendale: risponde solo a chi
 * appartiene all'azienda che possiede quel dominio, mai a visitatori o estranei.
 */
export const checkCompanyHandleAvailable = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((data: unknown) =>
    z
      .object({
        handle: z.string().trim().toLowerCase().min(1).max(32),
        domain: z.string().trim().toLowerCase().max(255).regex(/^@[a-z0-9.-]+\.[a-z]{2,}$/),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    // Lettura con i permessi del chiamante: il dominio è visibile solo ai membri.
    const { data: owned, error } = await context.supabase
      .from('org_domains').select('id').eq('domain', data.domain.slice(1)).eq('status', 'active').maybeSingle()
    if (error || !owned) return { ok: false as const, available: false }
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const address = `${data.handle}${data.domain}`
    const [aliasRes, memberRes, profileRes] = await Promise.all([
      supabaseAdmin.from('user_aliases').select('id').eq('address', address).maybeSingle(),
      supabaseAdmin.from('org_members').select('id').eq('address', address).maybeSingle(),
      supabaseAdmin.from('profiles').select('id').eq('mailcripty_address', address).maybeSingle(),
    ])
    if (aliasRes.error || memberRes.error || profileRes.error) {
      return { ok: false as const, available: false }
    }
    const taken = Boolean(aliasRes.data || memberRes.data || profileRes.data)
    return { ok: true as const, available: !taken }
  })

/**
 * Accesso con indirizzo @mailcripty.com (i punti non contano, regole stile Gmail).
 * L'email reale dell'account non viene mai restituita a chi non conosce la password:
 * l'accesso avviene qui e al browser tornano solo i token di sessione.
 */
export const signInWithAddress = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) =>
    z
      .object({
        address: z.string().trim().toLowerCase().min(3).max(255),
        password: z.string().min(1).max(1024),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    let email = data.address
    if (isMailCriptyAddress(email)) {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
      const { data: resolved } = await supabaseAdmin.rpc('resolve_login_email' as never, {
        _address: email,
      } as never)
      if (typeof resolved === 'string' && resolved) email = resolved
    }
    const { createClient } = await import('@supabase/supabase-js')
    const client = createClient(process.env['SUPABASE_URL']!, process.env['SUPABASE_PUBLISHABLE_KEY']!, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    })
    const { data: auth, error } = await client.auth.signInWithPassword({ email, password: data.password })
    if (error || !auth.session) return { ok: false as const, error: 'Credenziali non valide' }
    return {
      ok: true as const,
      access_token: auth.session.access_token,
      refresh_token: auth.session.refresh_token,
    }
  })

/** Ricerca del destinatario MailCripty (chiave pubblica) per gli utenti attivi. */
export const lookupRecipientAddress = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((data: unknown) =>
    z.object({ address: z.string().trim().toLowerCase().email().max(255) }).parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { data: rows, error } = await supabaseAdmin.rpc('lookup_recipient' as never, {
      _address: data.address,
    } as never)
    if (error) throw new Error('Ricerca destinatario non riuscita')
    const found = (rows as { id: string; email: string; public_key_jwk: string }[] | null)?.[0] ?? null
    // Restituisce solo ciò che serve a cifrare per quell'indirizzo esatto:
    // nessun dato di profilo, e l'indirizzo è quello già noto al chiamante.
    // Anche il proprio account e i suoi alias sono destinatari interni:
    // l'RPC risolve la proprietà, senza escludere il mittente.
    if (!found || !found.public_key_jwk) return { recipient: null }
    return {
      recipient: { id: found.id, email: data.address, public_key_jwk: found.public_key_jwk },
    }
  })

/**
 * Invia il link per creare/modificare la password. Risponde sempre "ok",
 * così non rivela se un indirizzo è registrato.
 */
export const requestPasswordReset = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) =>
    z
      .object({
        address: z.string().trim().toLowerCase().email().max(255),
        origin: z.string().url().max(255),
        token: z.string().max(4096).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    // Anti-robot prima di ogni ricerca: l'esito non dipende dall'indirizzo.
    const { verifyTurnstile, clientIpFrom } = await import('@/lib/turnstile.server')
    const { getRequest } = await import('@tanstack/react-start/server')
    const request = getRequest()
    const verdict = await verifyTurnstile(data.token, clientIpFrom(request), request.headers.get('host'))
    if (!verdict.ok) return { ok: false as const }
    let email = data.address
    if (isMailCriptyAddress(email)) {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
      const { data: resolved } = await supabaseAdmin.rpc('resolve_login_email' as never, {
        _address: email,
      } as never)
      if (typeof resolved === 'string' && resolved) email = resolved
    }
    const origin = resetOrigin(data.origin)
    const { createClient } = await import('@supabase/supabase-js')
    const client = createClient(process.env['SUPABASE_URL']!, process.env['SUPABASE_PUBLISHABLE_KEY']!, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    })
    await client.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/reset-password` }).catch(() => null)
    return { ok: true as const }
  })
