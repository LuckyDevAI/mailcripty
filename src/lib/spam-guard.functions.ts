import { createServerFn } from '@tanstack/react-start'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'

export type ClientSpamRule = { pattern: string; weight: number }

/**
 * Regole antispam aggiornabili lette dal database (livello 2 del motore server).
 * Servono al controllo lato client prima dell'invio: stesse regole, nessun round-trip.
 */
export const getClientSpamRules = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async (): Promise<{ rules: ClientSpamRule[]; updatedAt: string }> => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { data } = await supabaseAdmin
      .from('spam_rules')
      .select('pattern, weight')
      .eq('enabled', true)
      .order('weight', { ascending: false })
      .limit(200)
    const rules = ((data ?? []) as ClientSpamRule[]).filter(
      (r) => typeof r.pattern === 'string' && r.pattern.length > 1 && r.pattern.length < 200,
    )
    return { rules, updatedAt: new Date().toISOString() }
  })
