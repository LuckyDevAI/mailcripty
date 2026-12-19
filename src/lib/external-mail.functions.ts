import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireActiveAccount } from '@/lib/active-account-middleware'
import { isMailCriptyAddress } from '@/lib/site-edition'
import { EXTERNAL_SEND_PAUSED_MESSAGE } from '@/lib/external-abuse-rules'

const schema = z.object({
  to: z.string().trim().toLowerCase().email().max(255),
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(20000),
  scheduledAt: z.string().datetime().optional().nullable(),
  from: z.string().trim().toLowerCase().email().max(320).optional(),
})

export const sendExternalMail = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((data: unknown) => schema.parse(data))
  .handler(async ({ data, context }) => {
    const supabase = (context as any).supabase
    const userId = (context as any).userId as string

    const { data: mod } = await supabase
      .from('account_moderation')
      .select('suspended, mail_frozen, external_send_paused')
      .eq('user_id', userId)
      .maybeSingle()
    if (mod?.suspended || mod?.mail_frozen) {
      throw new Error('Account sospeso o posta congelata: invio non consentito.')
    }
    if (mod?.external_send_paused) throw new Error(EXTERNAL_SEND_PAUSED_MESSAGE)

    const { resolveOwnedSender } = await import('@/lib/sender-addresses.server')
    const senderAddress = await resolveOwnedSender(supabase, userId, data.from)

    if (isMailCriptyAddress(data.to)) {
      throw new Error('Indirizzo MailCripty: usa l’invio cifrato.')
    }

    const scheduled = data.scheduledAt && new Date(data.scheduledAt) > new Date()

    const { data: inserted, error } = await supabase
      .from('messages')
      .insert({
        sender_id: userId,
        recipient_id: null,
        sender_email: senderAddress,
        recipient_email: data.to,
        external_address: data.to,
        direction: 'outbound',
        is_encrypted: false,
        plain_subject: data.subject,
        plain_body: data.body,
        status: scheduled ? 'scheduled' : 'sent',
        scheduled_at: scheduled ? data.scheduledAt : null,
      })
      .select('id, recipient_email, sender_email, plain_subject, plain_body')
      .single()

    if (error) throw new Error(error.message)

    // Alias condiviso: copia nella posta inviata degli altri partecipanti.
    if (!scheduled) {
      try {
        const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
        const { sharedAliasGroup, groupMembers } = await import('@/lib/shared-aliases.server')
        const group = await sharedAliasGroup(supabaseAdmin, senderAddress)
        if (group && groupMembers(group).includes(userId)) {
          const copies = groupMembers(group).filter((m) => m !== userId).map((m) => ({
            sender_id: m, recipient_id: null, sender_email: senderAddress, recipient_email: data.to,
            external_address: data.to, direction: 'outbound', is_encrypted: false,
            plain_subject: data.subject, plain_body: data.body, status: 'sent',
            copied_from_message_id: inserted.id,
            read_at: new Date().toISOString(),
          }))
          if (copies.length) await (supabaseAdmin as any).from('messages').insert(copies)
        }
      } catch (e) {
        console.error('shared alias sent copy failed', e)
      }
    }

    if (scheduled) {
      return { id: inserted.id as string, sent: false, scheduled: true, reason: null }
    }

    // Deliver only the persisted, caller-owned message that passed quota checks.
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { sendUserMail } = await import('@/lib/user-mail.server')
    const result = await sendUserMail(supabaseAdmin, {
      userId,
      kind: 'message',
      template: 'external-message',
      to: inserted.recipient_email,
      senderAddress: inserted.sender_email,
      templateData: { senderAddress: inserted.sender_email, subject: inserted.plain_subject, body: inserted.plain_body },
      idempotencyKey: `external-message-${inserted.id}`,
    })

    return {
      id: inserted.id as string,
      sent: result.sent,
      scheduled: false,
      reason: (result as any).reason ?? null,
    }
  })
