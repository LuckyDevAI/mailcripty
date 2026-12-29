// Apprendimento da una singola segnalazione (spam / non spam).
// Usato sia subito quando l'utente segnala, sia dal riaddestramento notturno.

export type FeedbackApplied = {
  reputationUpdates: number
  tokensLearned: number
  newSignature: boolean
  aiDone: boolean
}

export async function applyFeedback(params: {
  feedbackId: string
  messageId: string | null
  senderEmail: string
  verdict: 'spam' | 'ham'
}): Promise<FeedbackApplied> {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const { embedText, domainOf, tokenize, AiBlockedError, pauseJob } = await import(
    '@/lib/spam.server'
  )

  const result: FeedbackApplied = {
    reputationUpdates: 0,
    tokensLearned: 0,
    newSignature: false,
    aiDone: true,
  }

  // Prima di ogni effetto condiviso, il database verifica il destinatario e
  // prenota questo feedback una sola volta, anche fra il job e l'azione immediata.
  const { data: claimed, error: claimError } = await supabaseAdmin.rpc('claim_spam_feedback_learning', {
    _feedback_id: params.feedbackId,
  })
  if (claimError || claimed !== true) return result

  const sender = params.senderEmail.toLowerCase()
  const domain = domainOf(sender)
  const delta = params.verdict === 'spam' ? 15 : -20

  // 1) Reputazione mittente e dominio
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
          spam_count: prev.spam_count + (params.verdict === 'spam' ? 1 : 0),
          ham_count: prev.ham_count + (params.verdict === 'ham' ? 1 : 0),
          updated_at: new Date().toISOString(),
        } as never)
        .eq('id', prev.id)
    } else {
      await supabaseAdmin.from('spam_reputation').insert({
        kind,
        value,
        score,
        spam_count: params.verdict === 'spam' ? 1 : 0,
        ham_count: params.verdict === 'ham' ? 1 : 0,
      } as never)
    }
    result.reputationUpdates++
  }

  if (!params.messageId) return result

  const { data: msg } = await supabaseAdmin
    .from('messages')
    .select('plain_subject, plain_body, recipient_id, recipient_email')
    .eq('id', params.messageId)
    .maybeSingle()
  const text = `${(msg as { plain_subject?: string } | null)?.plain_subject ?? ''}\n${
    (msg as { plain_body?: string } | null)?.plain_body ?? ''
  }`.trim()
  if (text.length <= 10) return result

  // 2) Parole apprese (statistica bayesiana, nessun costo AI)
  const tokens = tokenize(text)
  if (tokens.length > 0) {
    await supabaseAdmin.rpc('bump_spam_tokens', {
      _tokens: tokens,
      _verdict: params.verdict,
    } as never)
    result.tokensLearned = tokens.length
  }

  // 3) Impronta semantica dello spam confermato (richiede l'AI)
  if (params.verdict !== 'spam' || text.length <= 20) return result
  const { spamAiAllowed } = await import('@/lib/spam-ai-consent.server')
  if (!msg?.recipient_id || !(await spamAiAllowed(msg.recipient_id, msg.recipient_email))) return result
  try {
    const embedding = await embedText(text)
    const { data: near } = await supabaseAdmin.rpc('match_spam_signatures', {
      query_embedding: embedding as unknown as string,
      match_count: 1,
    })
    const best = ((near ?? []) as { id: string; similarity: number }[])[0]
    if (best && best.similarity >= 0.95) {
      await supabaseAdmin
        .from('spam_signatures')
        .update({ last_seen_at: new Date().toISOString() } as never)
        .eq('id', best.id)
    } else {
      await supabaseAdmin.from('spam_signatures').insert({
        sample: text.slice(0, 1000),
        embedding: embedding as unknown as string,
      } as never)
      result.newSignature = true
    }
  } catch (e) {
    result.aiDone = false
    if (e instanceof AiBlockedError) {
      await pauseJob(`AI non disponibile (${e.status})`)
    } else {
      console.error('spam signature failed', e)
    }
  }
  return result
}
