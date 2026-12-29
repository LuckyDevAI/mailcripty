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
    const { data: message, error } = await supabaseAdmin.from('messages').select('sender_id,recipient_id,status,thread_id,sender_email,recipient_email,created_at,sender_purged_at').eq('id', m.messageId).single()
    if (error || !message || message.sender_purged_at || message.recipient_id !== m.recipientId || !['sent','scheduled','draft'].includes(message.status)) throw new Error('Messaggio non autorizzato')
    if (message.sender_id !== context.userId) throw new Error('Messaggio non autorizzato')
    const { count, error: countError } = await supabaseAdmin.from('attachments').select('id', { count: 'exact', head: true }).eq('message_id', m.messageId)
    if (countError || (count ?? 0) >= 10) throw new Error('Limite allegati raggiunto')
    // Alias condiviso: le copie degli altri partecipanti si creano qui, senza rivelarli a chi scrive.
    const peers: { id: string; recipient_id: string }[] = []
    if (message.thread_id && message.recipient_id) {
      const { sharedAliasGroup } = await import('@/lib/shared-aliases.server')
      const group = await sharedAliasGroup(supabaseAdmin, message.recipient_email)
      if (group?.ownerId === message.recipient_id) {
        const { data: rows, error: peersError } = await supabaseAdmin.from('messages').select('id,recipient_id').eq('thread_id', message.thread_id).is('sender_id', null).eq('sender_email', message.sender_email).eq('recipient_email', message.recipient_email).eq('created_at', message.created_at)
        if (peersError) throw new Error('Impossibile salvare allegato')
        for (const row of rows) if (row.recipient_id && group.managerIds.includes(row.recipient_id)) peers.push({ id: row.id, recipient_id: row.recipient_id })
      }
    }
    const { s3Request } = await import('@/lib/hetzner-s3.server')
    const bytes = new Uint8Array(await data.file.arrayBuffer())
    const common = { filename: m.filename, mime_type: m.mime, size_bytes: bytes.byteLength, iv: m.iv, key_for_recipient: m.keyForRecipient }
    // Le copie appartengono a chi le riceve: chi scrive non può leggerne le righe.
    const copies = [
      { ...common, message_id: m.messageId, owner_id: context.userId, recipient_id: m.recipientId, key_for_sender: m.keyForSender },
      ...peers.map((peer) => ({ ...common, message_id: peer.id, owner_id: peer.recipient_id, recipient_id: peer.recipient_id, key_for_sender: m.keyForRecipient })),
    ].map((row) => ({ row, key: `${row.owner_id}/${crypto.randomUUID()}` }))
    const stored: string[] = []
    try {
      for (const { key } of copies) {
        await s3Request('PUT', key, bytes)
        stored.push(key)
      }
      const { error: insertError } = await supabaseAdmin.from('attachments').insert(copies.map(({ row, key }) => ({ ...row, storage_path: `${S3_ATTACHMENT_PREFIX}${key}` })))
      if (insertError) throw new Error('insert')
    } catch {
      await Promise.allSettled(stored.map((key) => s3Request('DELETE', key)))
      throw new Error('Impossibile salvare allegato')
    }
    return { error: null }
  })
