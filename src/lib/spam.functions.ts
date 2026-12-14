import { createServerFn } from '@tanstack/react-start'
import { requireActiveAccount } from '@/lib/active-account-middleware'

type ReportInput = { messageId: string }

/** Segnala un messaggio come spam: lo sposta in Spam e alimenta l'apprendimento. */
export const reportSpam = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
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
    const reported = msg as { sender_email: string; recipient_id: string | null } | null
    // Solo chi ha ricevuto il messaggio può segnalarlo: la reputazione è condivisa.
    if (error || !reported || reported.recipient_id !== userId) throw new Error('Messaggio non trovato')

    await supabase
      .from('messages')
      .update({ is_spam: true, spam_reason: 'Segnalato da te', spam_score: 100 } as never)
      .eq('id', data.messageId)

    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    // Una segnalazione per messaggio: ripeterla non pesa di nuovo sulla reputazione condivisa.
    const { data: previous, error: previousError } = await supabaseAdmin
      .from('spam_feedback')
      .select('id')
      .eq('user_id', userId)
      .eq('message_id', data.messageId)
      .eq('verdict', 'spam')
      .limit(1)
    if (previousError || (previous ?? []).length > 0) return { ok: true }

    const { data: fb } = await supabaseAdmin
      .from('spam_feedback')
      .insert({
        user_id: userId,
        message_id: data.messageId,
        sender_email: (msg as { sender_email: string }).sender_email,
        verdict: 'spam',
      } as never)
      .select('id')
      .maybeSingle()

    const fbId = (fb as { id: string } | null)?.id
    // Un inserimento duplicato, anche simultaneo, non avvia un secondo apprendimento.
    if (!fbId) return { ok: true }

    // Apprendimento immediato: reputazione e parole, senza aspettare la notte.
    try {
      const { applyFeedback } = await import('@/lib/spam-feedback.server')
      const applied = await applyFeedback({
        feedbackId: fbId,
        messageId: data.messageId,
        senderEmail: (msg as { sender_email: string }).sender_email,
        verdict: 'spam',
      })
      // Gia imparato: la notte non deve ricontarlo.
      if (fbId && applied.aiDone) {
        await supabaseAdmin
          .from('spam_feedback')
          .update({ processed_at: new Date().toISOString() } as never)
          .eq('id', fbId)
      }
    } catch (e) {
      console.error('apprendimento immediato non riuscito', e)
    }

    return { ok: true }
  })

/** Il messaggio non è spam: torna in arrivo e il mittente guadagna reputazione. */
export const reportNotSpam = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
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
    const row = msg as { sender_email: string; recipient_id: string | null } | null
    // Solo il destinatario può dichiarare "non spam" un messaggio ricevuto.
    if (error || !row || row.recipient_id !== userId) throw new Error('Messaggio non trovato')

    await supabase
      .from('messages')
      .update({ is_spam: false, spam_reason: null, spam_score: 0 } as never)
      .eq('id', data.messageId)

    // "Non spam" resta una preferenza personale: il mittente entra nella safelist
    // dell'utente, senza modificare la reputazione condivisa fra tutti gli account.
    const sender = row.sender_email.toLowerCase()
    const { data: settings } = await supabase
      .from('user_settings')
      .select('spam_safelist')
      .eq('user_id', userId)
      .maybeSingle()
    const list = ((settings as { spam_safelist?: string[] } | null)?.spam_safelist ?? [])
    if (settings && !list.includes(sender)) {
      await supabase
        .from('user_settings')
        .update({ spam_safelist: [...list, sender].slice(-500) } as never)
        .eq('user_id', userId)
    }

    return { ok: true }
  })
