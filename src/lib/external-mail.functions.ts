import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'

const schema = z.object({
  to: z.string().trim().toLowerCase().email().max(255),
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(20000),
  scheduledAt: z.string().datetime().optional().nullable(),
})

export const sendExternalMail = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => schema.parse(data))
  .handler(async ({ data, context }) => {
    const { sendTemplateEmail } = await import('@/lib/email-templates/send-email')
    const supabase = (context as any).supabase
    const userId = (context as any).userId as string

    const { data: mod } = await supabase
      .from('account_moderation')
      .select('suspended, mail_frozen')
      .eq('user_id', userId)
      .maybeSingle()
    if (mod?.suspended || mod?.mail_frozen) {
      throw new Error('Account sospeso o posta congelata: invio non consentito.')
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('email, mailcripty_address')
      .eq('id', userId)
      .maybeSingle()

    const senderAddress: string =
      (profile?.mailcripty_address as string | null) ?? (profile?.email as string | null) ?? ''

    if (data.to.endsWith('@mailcripty.com')) {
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
      .select('id')
      .single()

    if (error) throw new Error(error.message)

    if (scheduled) {
      return { id: inserted.id as string, sent: false, scheduled: true, reason: null }
    }

    const result = await sendTemplateEmail('external-message', data.to, {
      templateData: { senderAddress, subject: data.subject, body: data.body },
      idempotencyKey: `external-message-${inserted.id}`,
      ...(senderAddress ? { replyTo: senderAddress } : {}),
    })

    return {
      id: inserted.id as string,
      sent: result.sent,
      scheduled: false,
      reason: (result as any).reason ?? null,
    }
  })
