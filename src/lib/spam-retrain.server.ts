// Riaddestramento del filtro antispam: logica condivisa fra l'attività
// pianificata giornaliera e l'esecuzione manuale dal pannello /admin.
// Lavoro limitato per esecuzione, lock a riga singola, pausa persistita su blocco AI.

const BATCH = 200
const LEASE_MINUTES = 10

export type RetrainResult = {
  ok: boolean
  skipped?: string
  reputationUpdates: number
  newSignatures: number
  purgedSignatures: number
  purgedMessages: number
  tokensLearned: number
  probeOnly: boolean
  paused: string | null
}

export async function runSpamRetrain(): Promise<RetrainResult> {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const { embedText, domainOf, tokenize, AiBlockedError, pauseJob } = await import(
    '@/lib/spam.server',
  )

  const now = new Date()
  const { data: state } = await supabaseAdmin
    .from('spam_job_state')
    .select('lease_until, paused_reason')
    .eq('id', 'retrain')
    .maybeSingle()

  const lease = (state as { lease_until: string | null } | null)?.lease_until
  if (lease && new Date(lease) > now) {
    return {
      ok: true,
      skipped: 'already running',
      reputationUpdates: 0,
      newSignatures: 0,
      purgedSignatures: 0,
      purgedMessages: 0,
      tokensLearned: 0,
      probeOnly: false,
      paused: null,
    }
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
  let purgedSignatures = 0
  let purgedMessages = 0
  let tokensLearned = 0
  let aiBlocked: string | null = null

  try {
    const { data: feedback } = await supabaseAdmin
      .from('spam_feedback')
      .select('id, message_id, sender_email, verdict')
      .eq('review_status', 'approved')
      .is('processed_at', null)
      .order('created_at', { ascending: true })
      .limit(probeOnly ? 1 : BATCH)

    const rows = (feedback ?? []) as {
      id: string
      message_id: string | null
      sender_email: string
      verdict: 'spam' | 'ham'
    }[]

    const { applyFeedback } = await import('@/lib/spam-feedback.server')

    for (const row of rows) {
      const applied = await applyFeedback({
        feedbackId: row.id,
        messageId: row.message_id,
        senderEmail: row.sender_email,
        verdict: row.verdict,
      })
      reputationUpdates += applied.reputationUpdates
      tokensLearned += applied.tokensLearned
      if (applied.newSignature) newSignatures++
      if (!applied.aiDone) aiBlocked = aiBlocked ?? 'AI non disponibile'

      await supabaseAdmin
        .from('spam_feedback')
        .update({ processed_at: new Date().toISOString() } as never)
        .eq('id', row.id)
    }

    // Promozione: parole molto sbilanciate diventano regole visibili in /admin.
    const { data: strong } = await supabaseAdmin
      .from('spam_tokens')
      .select('token, weight, spam_count')
      .gte('weight', 0.95)
      .gte('spam_count', 5)
      .order('spam_count', { ascending: false })
      .limit(10)
    for (const t of (strong ?? []) as { token: string; weight: number }[]) {
      const { data: exists } = await supabaseAdmin
        .from('spam_rules')
        .select('id')
        .eq('pattern', t.token)
        .maybeSingle()
      if (!exists) {
        await supabaseAdmin.from('spam_rules').insert({
          pattern: t.token,
          is_regex: false,
          weight: 20,
          origin: 'learned',
        } as never)
      }
    }

    // Pulizia: impronte non più viste da 180 giorni, spam vecchio di 30 giorni.
    const cutoffSig = new Date(now.getTime() - 180 * 86400_000).toISOString()
    const { data: delSig } = await supabaseAdmin
      .from('spam_signatures')
      .delete()
      .lt('last_seen_at', cutoffSig)
      .select('id')
    purgedSignatures = (delSig ?? []).length

    const cutoffMsg = new Date(now.getTime() - 30 * 86400_000).toISOString()
    const { data: delMsg } = await supabaseAdmin
      .from('messages')
      .update({ deleted_at: new Date().toISOString() } as never)
      .eq('is_spam', true)
      .is('deleted_at', null)
      .lt('created_at', cutoffMsg)
      .select('id')
    purgedMessages = (delMsg ?? []).length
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
      last_result: {
        reputationUpdates,
        newSignatures,
        purgedSignatures,
        purgedMessages,
        tokensLearned,
        probeOnly,
        aiBlocked,
      },
    } as never)
    .eq('id', 'retrain')

  return {
    ok: true,
    reputationUpdates,
    newSignatures,
    purgedSignatures,
    purgedMessages,
    tokensLearned,
    probeOnly,
    paused: aiBlocked,
  }
}
