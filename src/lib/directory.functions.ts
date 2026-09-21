import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireActiveAccount } from '@/lib/active-account-middleware'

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

    if (domain === defaultDomain) {
      const { data: available, error } = await supabaseAdmin.rpc('is_handle_available' as never, {
        _handle: data.handle,
      } as never)
      if (error) return { ok: false as const, available: false }
      return { ok: true as const, available: Boolean(available) }
    }

    // Domini aziendali: verifica che l'indirizzo completo non sia già assegnato.
    const address = `${data.handle}${domain}`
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
 * Risolve il nome utente digitato all'accesso nell'indirizzo reale dell'account.
 * Sugli indirizzi @mailcripty.com i punti non contano (regole stile Gmail):
 * algeri.luca@ e algeriluca@ portano allo stesso account.
 */
export const resolveLoginEmail = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) =>
    z.object({ address: z.string().trim().toLowerCase().min(3).max(255) }).parse(data),
  )
  .handler(async ({ data }) => {
    if (!data.address.endsWith('@mailcripty.com')) return { email: data.address }
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const canonical =
      data.address.split('@')[0]!.replace(/\./g, '') + '@mailcripty.com'
    const { data: rows } = await supabaseAdmin
      .from('profiles')
      .select('email, mailcripty_address')
      .limit(2000)
    const match = (rows ?? []).find((r) => {
      const addr = (r.mailcripty_address ?? r.email ?? '').toLowerCase()
      if (!addr.endsWith('@mailcripty.com')) return false
      return addr.split('@')[0]!.replace(/\./g, '') + '@mailcripty.com' === canonical
    })
    return { email: match?.email ?? data.address }
  })

/** Ricerca del destinatario MailCripty (chiave pubblica) per gli utenti attivi. */
export const lookupRecipientAddress = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((data: unknown) =>
    z.object({ address: z.string().trim().toLowerCase().min(3).max(255) }).parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { data: rows, error } = await supabaseAdmin.rpc('lookup_recipient' as never, {
      _address: data.address,
    } as never)
    if (error) throw new Error(error.message)
    const found = (rows as { id: string; email: string; public_key_jwk: string }[] | null)?.[0] ?? null
    return { recipient: found }
  })
