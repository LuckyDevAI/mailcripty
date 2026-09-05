import { createServerFn } from '@tanstack/react-start'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'

async function assertAdmin(supabase: {
  rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown }>
}, userId: string) {
  const { data } = await supabase.rpc('has_role', { _user_id: userId, _role: 'admin' })
  if (data !== true) throw new Error('Accesso riservato agli amministratori')
}

/** Stato dell'aggiornamento giornaliero del filtro antispam e della versione pubblicata. */
export const getDailyMaintenanceStatus = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context
    await assertAdmin(supabase as never, userId)

    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const [
      { data: state },
      { count: pending },
      { count: signatures },
      { count: learnedWords },
      { count: learnedRules },
      { data: release },
    ] = await Promise.all([
        supabaseAdmin
          .from('spam_job_state')
          .select('last_run_at, last_result, paused_reason, paused_at, lease_until')
          .eq('id', 'retrain')
          .maybeSingle(),
        supabaseAdmin
          .from('spam_feedback')
          .select('id', { count: 'exact', head: true })
          .is('processed_at', null),
        supabaseAdmin.from('spam_signatures').select('token', { count: 'exact', head: true }),
        supabaseAdmin.from('spam_tokens').select('token', { count: 'exact', head: true }),
        supabaseAdmin
          .from('spam_rules')
          .select('id', { count: 'exact', head: true })
          .eq('origin', 'learned'),
        supabaseAdmin
          .from('desktop_releases')
          .select('version, published_at, is_published')
          .eq('is_published', true)
          .order('published_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ])

    return {
      spam: {
        lastRunAt: (state as { last_run_at: string | null } | null)?.last_run_at ?? null,
        lastResult: (state as { last_result: unknown } | null)?.last_result ?? null,
        pausedReason: (state as { paused_reason: string | null } | null)?.paused_reason ?? null,
        running: Boolean(
          (state as { lease_until: string | null } | null)?.lease_until &&
            new Date((state as { lease_until: string }).lease_until) > new Date(),
        ),
        pendingFeedback: pending ?? 0,
        signatures: signatures ?? 0,
        learnedWords: learnedWords ?? 0,
        learnedRules: learnedRules ?? 0,
      },
      app: {
        version: (release as { version: string } | null)?.version ?? null,
        publishedAt: (release as { published_at: string | null } | null)?.published_at ?? null,
      },
    }
  })

/** Esegue subito il riaddestramento giornaliero, senza aspettare l'attività notturna. */
export const runDailyMaintenanceNow = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context
    await assertAdmin(supabase as never, userId)
    const { runSpamRetrain } = await import('@/lib/spam-retrain.server')
    return await runSpamRetrain()
  })

/** Riattiva il filtro dopo una pausa (credito AI ripristinato). */
export const resumeSpamJob = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context
    await assertAdmin(supabase as never, userId)
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    await supabaseAdmin
      .from('spam_job_state')
      .update({ paused_reason: null, paused_at: null, lease_until: null } as never)
      .eq('id', 'retrain')
    return { ok: true }
  })
