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
    z.object({ handle: z.string().trim().toLowerCase().min(1).max(32) }).parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { data: available, error } = await supabaseAdmin.rpc('is_handle_available' as never, {
      _handle: data.handle,
    } as never)
    if (error) return { ok: false as const, available: false }
    return { ok: true as const, available: Boolean(available) }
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
