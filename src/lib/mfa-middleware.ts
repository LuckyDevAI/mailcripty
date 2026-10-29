import { createMiddleware } from '@tanstack/react-start'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'
import { assertMfaSession } from '@/lib/mfa-session'

/** Revalidate current factor state before any private operation, including admin reads. */
export const requireMfaSession = createMiddleware({ type: 'function' })
  .middleware([requireSupabaseAuth])
  .server(async ({ next, context }) => {
    await assertMfaSession(context.supabase)
    return next({ context })
  })