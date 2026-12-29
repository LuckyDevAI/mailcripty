import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireActiveAccount } from '@/lib/active-account-middleware'
import { S3_ATTACHMENT_PREFIX } from '@/lib/attachment-storage'
import { BLOCKED_ATTACHMENT_MESSAGE, isBlockedAttachment, safeAttachmentMime } from '@/lib/attachment-policy'

const metadata = z.object({ messageId: z.string().uuid(), recipientId: z.string().uuid().nullable(), filename: z.string().min(1).max(255), mime: z.string().max(255), iv: z.string().max(100), keyForRecipient: z.string().max(2000).nullable(), keyForSender: z.string().max(2000).nullable() })
export const uploadS3Attachment = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((value: unknown) => {
    if (!(value instanceof FormData)) throw new Error('File non valido')
    const file = value.get('file')
    if (!(file instanceof Blob) || file.size < 16 || file.size > 30 * 1024 * 1024 + 16) throw new Error('Dimensione allegato non valida')
    const parsed = metadata.parse(JSON.parse(String(value.get('metadata'))))
    // I byte arrivano già cifrati: il server controlla nome e tipo dichiarato, il browser il contenuto.
    if (isBlockedAttachment(parsed.filename, parsed.mime)) throw new Error(BLOCKED_ATTACHMENT_MESSAGE)
    return { file, metadata: { ...parsed, mime: safeAttachmentMime(parsed.mime) } }
  })
  .handler(async ({ data, context }) => {
    const m = data.metadata
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { data: message, error } = await supabaseAdmin.from('messages').select('sender_id,recipient_id,status,thread_id,sender_email,recipient_email,created_at').eq('id', m.messageId).single()
    if (error || !message || message.recipient_id !== m.recipientId || !['sent','scheduled','draft'].includes(message.status)) throw new Error('Messaggio non autorizzato')
    let authorized = message.sender_id === context.userId
    if (!authorized && message.sender_id === null && message.thread_id) {
      // Peers are inbox-only rows. Tie them to the same atomic send, not just a reusable thread.
      const { data: primary, error: primaryError } = await supabaseAdmin.from('messages').select('id').eq('thread_id', message.thread_id).eq('sender_id', context.userId).eq('sender_email', message.sender_email).eq('recipient_email', message.recipient_email).eq('created_at', message.created_at).limit(1).maybeSingle()
      if (!primaryError && primary) {
        const { sharedDeliveryTargets } = await import('@/lib/shared-aliases.server')
        const delivery = await sharedDeliveryTargets(supabaseAdmin, message.recipient_email)
        authorized = !!delivery?.targets.some((target: { id: string }) => target.id === m.recipientId)
      }
    }
    if (!authorized) throw new Error('Messaggio non autorizzato')
    const { count, error: countError } = await supabaseAdmin.from('attachments').select('id', { count: 'exact', head: true }).eq('message_id', m.messageId)
    if (countError || (count ?? 0) >= 10) throw new Error('Limite allegati raggiunto')
    const { s3Request } = await import('@/lib/hetzner-s3.server')
    const key = `${context.userId}/${crypto.randomUUID()}`
    const bytes = new Uint8Array(await data.file.arrayBuffer())
    await s3Request('PUT', key, bytes)
    const { error: insertError } = await supabaseAdmin.from('attachments').insert({ message_id: m.messageId, owner_id: context.userId, recipient_id: m.recipientId, storage_path: `${S3_ATTACHMENT_PREFIX}${key}`, filename: m.filename, mime_type: m.mime, size_bytes: bytes.byteLength, iv: m.iv, key_for_recipient: m.keyForRecipient, key_for_sender: m.keyForSender })
    if (insertError) { await s3Request('DELETE', key); throw new Error('Impossibile salvare allegato') }
    return { error: null }
  })
