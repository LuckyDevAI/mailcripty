import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/integrations/supabase/types'
import { COMPLAINT_WINDOW_DAYS, complaintCountSince, shouldPauseExternalSending } from '@/lib/external-abuse-rules'
import { userMailIdentity } from '@/lib/user-mail-identity'

type Db = SupabaseClient<Database>
export type UserMailKind = 'message' | 'autoreply' | 'secure_notice'

/** True when an admin or the complaint rule stopped this account from mailing outside MailCripty. */
export async function externalSendingPaused(db: Db, userId: string): Promise<boolean> {
  const { data, error } = await db.from('account_moderation')
    .select('external_send_paused').eq('user_id', userId).maybeSingle()
  if (error) throw new Error(error.message)
  return Boolean(data?.external_send_paused)
}

/**
 * Sends mail written by a user under the user's own "via MailCripty" identity and
 * remembers which account sent it, so a later bounce or complaint reaches that account.
 */
export async function sendUserMail(admin: Db, input: {
  userId: string
  kind: UserMailKind
  template: 'external-message' | 'secure-notice'
  to: string
  senderAddress: string | null
  templateData: Record<string, unknown>
  idempotencyKey: string
}) {
  const { sendTemplateEmail } = await import('@/lib/email-templates/send-email')
  const identity = userMailIdentity(input.senderAddress)
  const result = await sendTemplateEmail(input.template, input.to, {
    templateData: input.templateData,
    idempotencyKey: input.idempotencyKey,
    fromName: identity.fromName,
    ...(identity.fromAddress ? { fromAddress: identity.fromAddress } : {}),
    ...(input.senderAddress ? { replyTo: input.senderAddress } : {}),
  })
  if (result.sent && result.messageId) {
    const { error } = await admin.from('external_send_log').upsert(
      { provider_message_id: result.messageId, user_id: input.userId, kind: input.kind },
      { onConflict: 'provider_message_id', ignoreDuplicates: true },
    )
    if (error) console.error('external send log failed', error.message)
  }
  return result
}

async function senderOf(admin: Db, providerMessageId: string, recipient: string, nowMs: number): Promise<string | null> {
  if (providerMessageId) {
    const { data, error } = await admin.from('external_send_log')
      .select('user_id').eq('provider_message_id', providerMessageId).maybeSingle()
    if (error) throw new Error(error.message)
    if (data) return data.user_id
  }
  if (!recipient) return null
  const since = new Date(nowMs - COMPLAINT_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString()
  const { data: message, error: messageError } = await admin.from('messages')
    .select('sender_id').eq('external_address', recipient).eq('direction', 'outbound')
    .not('sender_id', 'is', null).gte('created_at', since)
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (messageError) throw new Error(messageError.message)
  if (message?.sender_id) return message.sender_id
  const { data: thread, error: threadError } = await admin.from('secure_threads')
    .select('sender_id').eq('recipient_email', recipient).gte('created_at', since)
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (threadError) throw new Error(threadError.message)
  return thread?.sender_id ?? null
}

/**
 * Attributes a bounce or a spam complaint to the account that sent the mail. Safe to
 * repeat for the same event: the report is stored once and the pause is re-evaluated.
 */
export async function recordDeliveryReport(admin: Db, input: {
  eventId: string
  kind: 'bounce' | 'complaint'
  providerMessageId: string
  recipient: string
  nowMs: number
}): Promise<{ userId: string | null; paused: boolean }> {
  const userId = await senderOf(admin, input.providerMessageId, input.recipient.trim().toLowerCase(), input.nowMs)
  if (!userId) return { userId: null, paused: false }

  const { error } = await admin.from('external_delivery_reports').upsert(
    { event_id: input.eventId, user_id: userId, kind: input.kind },
    { onConflict: 'event_id', ignoreDuplicates: true },
  )
  if (error) throw new Error(error.message)
  if (input.kind !== 'complaint') return { userId, paused: false }

  const { data: moderation, error: moderationError } = await admin.from('account_moderation')
    .select('external_send_paused, external_send_resumed_at').eq('user_id', userId).maybeSingle()
  if (moderationError) throw new Error(moderationError.message)
  if (moderation?.external_send_paused) return { userId, paused: true }

  const { count, error: countError } = await admin.from('external_delivery_reports')
    .select('event_id', { count: 'exact', head: true })
    .eq('user_id', userId).eq('kind', 'complaint')
    .gte('created_at', complaintCountSince(input.nowMs, moderation?.external_send_resumed_at))
  if (countError) throw new Error(countError.message)
  if (!shouldPauseExternalSending(count ?? 0)) return { userId, paused: false }

  const now = new Date(input.nowMs).toISOString()
  const { error: pauseError } = await admin.from('account_moderation').upsert(
    { user_id: userId, external_send_paused: true, external_send_paused_at: now, updated_at: now },
    { onConflict: 'user_id' },
  )
  if (pauseError) throw new Error(pauseError.message)
  return { userId, paused: true }
}
