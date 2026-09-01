import { createFileRoute } from '@tanstack/react-router'

// Riaddestramento giornaliero del filtro antispam.
// Chiamato da un'attività pianificata del database con bearer segreto.
// Lavoro limitato per esecuzione, lock a riga singola, pausa persistita su blocco AI.
const BATCH = 200
const LEASE_MINUTES = 10

export const Route = createFileRoute('/api/public/spam-retrain')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env['MAIL_CRON_SECRET']
        if (!secret) return new Response('Server configuration error', { status: 500 })
        if ((request.headers.get('authorization') ?? '') !== `Bearer ${secret}`) {
          return new Response('Unauthorized', { status: 401 })
        }

        const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
        const { embedText, domainOf, AiBlockedError, pauseJob } = await import('@/lib/spam.server')

        const now = new Date()
        const { data: state } = await supabaseAdmin
          .from('spam_job_state')
          .select('lease_until, paused_reason')
          .eq('id', 'retrain')
          .maybeSingle()

        const lease = (state as { lease_until: string | null } | null)?.lease_until
        if (lease && new Date(lease) > now) {
          return Response.json({ skipped: 'already running' })
        }

        const paused = (state as { paused_reason: string | null } | null)?.paused_reason
        // In pausa: si tenta una sola impronta di prova per capire se l'AI è tornata.
        const probeOnly = Boolean(paused)

        await supabaseAdmin
          .from('spam_job_state')
          .update({
            lease_until: new Date(now.getTime() + LEASE_MINUTES * 60_000).toISOString(),
          } as never)
          .eq('id', 'retrain')

        let reputationUpdates = 0
        let newSignatures = 0
        let aiBlocked: string | null = null

        try {
          const { data: feedback } = await supabaseAdmin
            .from('spam_feedback')
            .select('id, message_id, sender_email, verdict')
            .is('processed_at', null)
            .order('created_at', { ascending: true })
            .limit(probeOnly ? 1 : BATCH)

          const rows = (feedback ?? []) as {
            id: string
            message_id: string | null
            sender_email: string
            verdict: 'spam' | 'ham'
          }[]

          for (const row of rows) {
            const sender = row.sender_email.toLowerCase()
            const domain = domainOf(sender)
            const delta = row.verdict === 'spam' ? 15 : -20

            for (const [kind, value] of [
              ['sender', sender],
              ['domain', domain],
            ] as const) {
              if (!value) continue
              const { data: existing } = await supabaseAdmin
                .from('spam_reputation')
                .select('id, score, spam_count, ham_count')
                .eq('kind', kind)
                .eq('value', value)
                .maybeSingle()
              const prev = existing as {
                id: string
                score: number
                spam_count: number
                ham_count: number
              } | null
              const score = Math.max(-100, Math.min(100, (prev?.score ?? 0) + delta))
              if (prev) {
                await supabaseAdmin
                  .from('spam_reputation')
                  .update({
                    score,
                    spam_count: prev.spam_count + (row.verdict === 'spam' ? 1 : 0),
                    ham_count: prev.ham_count + (row.verdict === 'ham' ? 1 : 0),
                    updated_at: new Date().toISOString(),
                  } as never)
                  .eq('id', prev.id)
              } else {
                await supabaseAdmin.from('spam_reputation').insert({
                  kind,
                  value,
                  score,
                  spam_count: row.verdict === 'spam' ? 1 : 0,
                  ham_count: row.verdict === 'ham' ? 1 : 0,
                } as never)
              }
              reputationUpdates++
            }

            // Nuova impronta semantica per gli spam confermati.
            if (row.verdict === 'spam' && row.message_id) {
              const { data: msg } = await supabaseAdmin
                .from('messages')
                .select('plain_subject, plain_body')
                .eq('id', row.message_id)
                .maybeSingle()
              const text = `${msg?.plain_subject ?? ''}\n${msg?.plain_body ?? ''}`.trim()
              if (text.length > 20) {
                const embedding = await embedText(text)
                const { data: near } = await supabaseAdmin.rpc('match_spam_signatures', {
                  query_embedding: embedding as unknown as string,
                  match_count: 1,
                })
                const best = ((near ?? []) as { id: string; similarity: number }[])[0]
                if (best && best.similarity >= 0.95) {
                  await supabaseAdmin
                    .from('spam_signatures')
                    .update({ hits: undefined, last_seen_at: new Date().toISOString() } as never)
                    .eq('id', best.id)
                } else {
                  await supabaseAdmin.from('spam_signatures').insert({
                    sample: text.slice(0, 1000),
                    embedding: embedding as unknown as string,
                  } as never)
                  newSignatures++
                }
              }
            }

            await supabaseAdmin
              .from('spam_feedback')
              .update({ processed_at: new Date().toISOString() } as never)
              .eq('id', row.id)
          }

          // Pulizia: impronte non più viste da 180 giorni, spam vecchio di 30 giorni.
          const cutoffSig = new Date(now.getTime() - 180 * 86400_000).toISOString()
          await supabaseAdmin.from('spam_signatures').delete().lt('last_seen_at', cutoffSig)
          const cutoffMsg = new Date(now.getTime() - 30 * 86400_000).toISOString()
          await supabaseAdmin
            .from('messages')
            .update({ deleted_at: new Date().toISOString() } as never)
            .eq('is_spam', true)
            .is('deleted_at', null)
            .lt('created_at', cutoffMsg)
        } catch (e) {
          if (e instanceof AiBlockedError) {
            aiBlocked = `AI non disponibile (${e.status})`
            await pauseJob(aiBlocked)
          } else {
            console.error('spam-retrain failed', e)
          }
        }

        await supabaseAdmin
          .from('spam_job_state')
          .update({
            lease_until: null,
            last_run_at: new Date().toISOString(),
            ...(aiBlocked ? {} : { paused_reason: null, paused_at: null }),
            last_result: { reputationUpdates, newSignatures, probeOnly, aiBlocked },
          } as never)
          .eq('id', 'retrain')

        return Response.json({ ok: true, reputationUpdates, newSignatures, paused: aiBlocked })
      },
    },
  },
})
