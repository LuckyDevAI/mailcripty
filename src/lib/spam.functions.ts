import { createServerFn } from '@tanstack/react-start'
import { requireActiveAccount } from '@/lib/active-account-middleware'

type ReportInput = { messageId: string }

/** Sposta il mittente fra l'elenco bloccati e quello sicuro del solo utente. */
async function setSenderPreference(
  supabase: { from: (table: 'user_settings') => any },
  userId: string,
  senderEmail: string,
  verdict: 'spam' | 'ham',
) {
  const sender = senderEmail.toLowerCase()
  const { data: settings } = await supabase
    .from('user_settings')
    .select('spam_safelist, spam_blocklist')
    .eq('user_id', userId)
    .maybeSingle()
  if (!settings) return
  const without = (list: string[] | null) => (list ?? []).filter((v) => v.toLowerCase() !== sender)
  const safe = without(settings.spam_safelist)
  const blocked = without(settings.spam_blocklist)
  ;(verdict === 'spam' ? blocked : safe).push(sender)
  await supabase
    .from('user_settings')
    .update({ spam_safelist: safe.slice(-500), spam_blocklist: blocked.slice(-500) })
    .eq('user_id', userId)
}

/** Segnala un messaggio come spam: lo sposta in Spam e lo propone agli amministratori. */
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

    // Effetto immediato, ma solo per chi segnala.
    await setSenderPreference(supabase, userId, reported.sender_email, 'spam')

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

    // Il filtro condiviso impara solo dopo l'approvazione di un amministratore:
    // una singola segnalazione non può cambiare la posta degli altri.
    const { error: saveError } = await supabaseAdmin.from('spam_feedback').insert({
      user_id: userId,
      message_id: data.messageId,
      sender_email: reported.sender_email,
      verdict: 'spam',
      review_status: 'pending',
    } as never)
    if (saveError) console.error('segnalazione non registrata', saveError.message)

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
    await setSenderPreference(supabase, userId, row.sender_email, 'ham')

    return { ok: true }
  })
