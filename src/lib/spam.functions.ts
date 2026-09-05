import { createServerFn } from '@tanstack/react-start'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'

type ReportInput = { messageId: string }

/** Segnala un messaggio come spam: lo sposta in Spam e alimenta l'apprendimento. */
export const reportSpam = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: ReportInput) => {
    if (!input?.messageId) throw new Error('messageId mancante')
    return input
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context
    const { data: msg, error } = await supabase
      .from('messages')
      .select('id, sender_email, recipient_id')
      .eq('id', data.messageId)
      .maybeSingle()
    if (error || !msg) throw new Error('Messaggio non trovato')

    await supabase
      .from('messages')
      .update({ is_spam: true, spam_reason: 'Segnalato da te', spam_score: 100 } as never)
      .eq('id', data.messageId)

    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    await supabaseAdmin.from('spam_feedback').insert({
      user_id: userId,
      message_id: data.messageId,
      sender_email: (msg as { sender_email: string }).sender_email,
      verdict: 'spam',
    } as never)

    // Apprendimento immediato: reputazione e parole, senza aspettare la notte.
    try {
      const { applyFeedback } = await import('@/lib/spam-feedback.server')
      await applyFeedback({
        messageId: data.messageId,
        senderEmail: (msg as { sender_email: string }).sender_email,
        verdict: 'spam',
      })
    } catch (e) {
      console.error('apprendimento immediato non riuscito', e)
    }

    return { ok: true }
  })

/** Il messaggio non è spam: torna in arrivo e il mittente guadagna reputazione. */
export const reportNotSpam = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: ReportInput) => {
    if (!input?.messageId) throw new Error('messageId mancante')
    return input
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context
    const { data: msg, error } = await supabase
      .from('messages')
      .select('id, sender_email')
      .eq('id', data.messageId)
      .maybeSingle()
    if (error || !msg) throw new Error('Messaggio non trovato')

    await supabase
      .from('messages')
      .update({ is_spam: false, spam_reason: null, spam_score: 0 } as never)
      .eq('id', data.messageId)

    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    await supabaseAdmin.from('spam_feedback').insert({
      user_id: userId,
      message_id: data.messageId,
      sender_email: (msg as { sender_email: string }).sender_email,
      verdict: 'ham',
    } as never)

    try {
      const { applyFeedback } = await import('@/lib/spam-feedback.server')
      await applyFeedback({
        messageId: data.messageId,
        senderEmail: (msg as { sender_email: string }).sender_email,
        verdict: 'ham',
      })
    } catch (e) {
      console.error('apprendimento immediato non riuscito', e)
    }

    return { ok: true }
  })
