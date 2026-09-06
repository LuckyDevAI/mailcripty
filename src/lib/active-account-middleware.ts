import { createMiddleware } from '@tanstack/react-start'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'

/**
 * Confine di sicurezza comune per tutte le funzioni riservate.
 * Una sessione valida non basta: un account sospeso non può eseguire RPC.
 */
export const requireActiveAccount = createMiddleware({ type: 'function' })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    const { data, error } = await context.supabase
      .from('account_moderation')
      .select('suspended')
      .eq('user_id', context.userId)
      .maybeSingle()

    if (error) throw new Error('Impossibile verificare lo stato dell’account')
    if (data?.suspended) throw new Error('Account sospeso')

    return next({ context })
  })
