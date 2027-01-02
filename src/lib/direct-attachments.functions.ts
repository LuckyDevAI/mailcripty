import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireActiveAccount } from '@/lib/active-account-middleware'
import {
  ATTACHMENT_CHUNK_BYTES,
  MAX_ATTACHMENT_COUNT,
  MAX_ATTACHMENT_PARTS,
  DEFAULT_SECURE_LINK_EXPIRY_DAYS,
  attachmentLimit,
  isSecureLinkExpiryDays,
} from '@/lib/plan-limits'
import { S3_ATTACHMENT_PREFIX } from '@/lib/attachment-storage'

const uuid = z.string().uuid()
const size = z.number().int().min(0).max(100 * 1024 * 1024)
const uploadId = z.string().min(1).max(1024)
const wrappedKey = z.string().max(4000).nullable()
const encryptedMetadata = z.string().min(1).max(12_000)
const noncePrefix = z.string().regex(/^[A-Za-z0-9+/]{12}=$/)

type Admin = any

type MessageAccess = {
  id: string
  sender_id: string
  recipient_id: string | null
  recipient_email: string
  sender_email: string
  thread_id: string | null
  created_at: string
  status: string
  sender_purged_at: string | null
}

async function activePlan(admin: Admin, userId: string): Promise<'free' | 'top' | 'pro'> {
  const { data, error } = await admin.from('user_plans').select('plan,expires_at').eq('user_id', userId).maybeSingle()
  if (error) throw new Error('Piano non disponibile')
  if (!data || (data.expires_at && new Date(data.expires_at) <= new Date())) return 'free'
  return data.plan === 'pro' || data.plan === 'top' ? data.plan : 'free'
}

async function ownedMessage(
  admin: Admin,
  userId: string,
  messageId: string,
  recipientId: string | null,
): Promise<MessageAccess> {
  const { data, error } = await admin
    .from('messages')
    .select('id,sender_id,recipient_id,recipient_email,sender_email,thread_id,created_at,status,sender_purged_at')
    .eq('id', messageId)
    .single()
  if (error || !data || data.sender_id !== userId || data.sender_purged_at || data.recipient_id !== recipientId) {
    throw new Error('Messaggio non autorizzato')
  }
  if (!['sent', 'scheduled', 'draft'].includes(data.status)) throw new Error('Messaggio non autorizzato')
  return data as MessageAccess
}

async function assertMessageCapacity(admin: Admin, messageId: string, userId: string, sizeBytes: number): Promise<void> {
  const plan = await activePlan(admin, userId)
  const limit = attachmentLimit(plan, 'internal')
  if (sizeBytes > limit) throw new Error(`Il piano consente allegati fino a ${Math.round(limit / 1024 / 1024)} MB per messaggio`)
  const [{ count, error: countError }, { data: rows, error: rowsError }] = await Promise.all([
    admin.from('attachments').select('id', { count: 'exact', head: true }).eq('message_id', messageId),
    admin.from('attachments').select('size_bytes,plain_size_bytes').eq('message_id', messageId),
  ])
  if (countError || rowsError) throw new Error('Spazio allegati non disponibile')
  if ((count ?? 0) >= MAX_ATTACHMENT_COUNT) throw new Error('Limite allegati raggiunto')
  const used = (rows ?? []).reduce((sum: number, row: any) => sum + Number(row.plain_size_bytes ?? row.size_bytes ?? 0), 0)
  if (used + sizeBytes > limit) throw new Error('Il totale degli allegati supera il limite del piano')
}

async function sharedPeers(admin: Admin, message: MessageAccess): Promise<{ id: string; recipient_id: string }[]> {
  if (!message.thread_id || !message.recipient_id) return []
  const { sharedAliasGroup } = await import('@/lib/shared-aliases.server')
  const group = await sharedAliasGroup(admin, message.recipient_email)
  if (!group || group.ownerId !== message.recipient_id) return []
  const { data, error } = await admin
    .from('messages')
    .select('id,recipient_id')
    .eq('thread_id', message.thread_id)
    .is('sender_id', null)
    .eq('sender_email', message.sender_email)
    .eq('recipient_email', message.recipient_email)
    .eq('created_at', message.created_at)
  if (error) throw new Error('Impossibile salvare allegato')
  return (data ?? []).filter((row: any) => row.recipient_id && group.managerIds.includes(row.recipient_id))
}

function attachmentKey(userId: string, attachmentId: string, expiryDays?: number): string {
  return `${expiryDays ? `exp-${expiryDays}d/` : ''}${userId}/${attachmentId}`
}

async function beginMultipart(key: string): Promise<{ uploadId: string; uploads: { partNumber: number; url: string }[] }> {
  const { s3Request, s3PresignedUrl } = await import('@/lib/hetzner-s3.server')
  const response = await s3Request('POST', key, undefined, { query: { uploads: '' } })
  const xml = await response.text()
  const match = xml.match(/<UploadId>([^<]+)<\/UploadId>/)
  if (!match?.[1]) throw new Error('Caricamento non disponibile')
  const id = match[1]
  return { uploadId: id, uploads: [] }
}

function partUrls(key: string, id: string, partCount: number): Promise<{ partNumber: number; url: string }[]> {
  return import('@/lib/hetzner-s3.server').then(({ s3PresignedUrl }) =>
    Array.from({ length: partCount }, (_, index) => ({
      partNumber: index + 1,
      url: s3PresignedUrl('PUT', key, { query: { partNumber: index + 1, uploadId: id }, expiresSeconds: 900 }),
    })),
  )
}

const beginMessageSchema = z.object({ messageId: uuid, recipientId: uuid.nullable(), sizeBytes: size })
export const beginDirectAttachment = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((data: unknown) => beginMessageSchema.parse(data))
  .handler(async ({ data, context }) => {
    const userId = context.userId as string
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const message = await ownedMessage(supabaseAdmin, userId, data.messageId, data.recipientId)
    await assertMessageCapacity(supabaseAdmin, data.messageId, userId, data.sizeBytes)
    const attachmentId = crypto.randomUUID()
    const key = attachmentKey(userId, attachmentId)
    const partCount = Math.max(1, Math.ceil(data.sizeBytes / ATTACHMENT_CHUNK_BYTES))
    if (partCount > MAX_ATTACHMENT_PARTS) throw new Error('Troppe parti per questo allegato')
    const { uploadId: id } = await beginMultipart(key)
    return {
      attachmentId,
      uploadId: id,
      chunkSize: ATTACHMENT_CHUNK_BYTES,
      partCount,
      uploads: await partUrls(key, id, partCount),
      // Il messaggio è stato autorizzato dal server; il client non riceve altri partecipanti.
      threadId: message.thread_id,
    }
  })

const partSchema = z.object({ partNumber: z.number().int().min(1).max(MAX_ATTACHMENT_PARTS), etag: z.string().min(1).max(300) })
const completeMessageSchema = z.object({
  messageId: uuid,
  recipientId: uuid.nullable(),
  attachmentId: uuid,
  uploadId,
  sizeBytes: size,
  chunkCount: z.number().int().min(1).max(MAX_ATTACHMENT_PARTS),
  noncePrefix,
  iv: z.string().min(1).max(64),
  encryptedMetadata,
  keyForRecipient: wrappedKey,
  keyForSender: wrappedKey,
  parts: z.array(partSchema).min(1).max(MAX_ATTACHMENT_PARTS),
})

async function completeMultipart(key: string, id: string, parts: { partNumber: number; etag: string }[]): Promise<number> {
  const { s3Request } = await import('@/lib/hetzner-s3.server')
  const ordered = [...parts].sort((a, b) => a.partNumber - b.partNumber)
  const xml = `<CompleteMultipartUpload>${ordered.map((part) => `<Part><PartNumber>${part.partNumber}</PartNumber><ETag>${part.etag.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</ETag></Part>`).join('')}</CompleteMultipartUpload>`
  await s3Request('POST', key, xml, { query: { uploadId: id }, contentType: 'application/xml' })
  const head = await s3Request('HEAD', key)
  const actual = Number(head.headers.get('content-length'))
  if (!Number.isSafeInteger(actual) || actual < 0) throw new Error('Dimensione allegato non disponibile')
  return actual
}

async function removeCompletedObject(key: string): Promise<void> {
  const { s3Request } = await import('@/lib/hetzner-s3.server')
  await s3Request('DELETE', key).catch(() => undefined)
}

export const completeDirectAttachment = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((data: unknown) => completeMessageSchema.parse(data))
  .handler(async ({ data, context }) => {
    const userId = context.userId as string
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const message = await ownedMessage(supabaseAdmin, userId, data.messageId, data.recipientId)
    await assertMessageCapacity(supabaseAdmin, data.messageId, userId, data.sizeBytes)
    const expectedChunks = Math.max(1, Math.ceil(data.sizeBytes / ATTACHMENT_CHUNK_BYTES))
    if (data.chunkCount !== expectedChunks || data.parts.length !== expectedChunks || data.parts.some((p, i) => p.partNumber !== i + 1)) {
      throw new Error('Parti allegato non valide')
    }
    const key = attachmentKey(userId, data.attachmentId)
    const actual = await completeMultipart(key, data.uploadId, data.parts)
    const expectedSize = data.sizeBytes + expectedChunks * 16
    if (actual !== expectedSize) {
      await removeCompletedObject(key)
      throw new Error('Dimensione del file cifrato non valida')
    }
    const peers = await sharedPeers(supabaseAdmin, message)
    const common = {
      cipher_id: data.attachmentId,
      storage_path: `${S3_ATTACHMENT_PREFIX}${key}`,
      filename: 'encrypted-file',
      mime_type: 'application/octet-stream',
      size_bytes: actual,
      plain_size_bytes: data.sizeBytes,
      iv: data.iv,
      encrypted_metadata: data.encryptedMetadata,
      nonce_prefix: data.noncePrefix,
      chunk_count: data.chunkCount,
      encryption_version: 2,
      expires_at: null,
      key_for_recipient: data.keyForRecipient,
    }
    const rows = [
      { ...common, id: data.attachmentId, message_id: data.messageId, owner_id: userId, recipient_id: data.recipientId, key_for_sender: data.keyForSender },
      ...peers.map((peer) => ({ ...common, id: crypto.randomUUID(), message_id: peer.id, owner_id: peer.recipient_id, recipient_id: peer.recipient_id, key_for_sender: data.keyForRecipient })),
    ]
    const { error } = await supabaseAdmin.from('attachments').insert(rows as any)
    if (error) {
      await removeCompletedObject(key)
      throw new Error('Impossibile salvare allegato')
    }
    return { error: null, attachmentId: data.attachmentId }
  })

const secureBeginSchema = z.object({ threadId: uuid, sizeBytes: size })
async function ownedSecureThread(admin: Admin, userId: string, threadId: string): Promise<{ id: string; expires_at: string; expiry_days: number }> {
  const { data, error } = await admin.from('secure_threads').select('id,sender_id,expires_at,expiry_days').eq('id', threadId).single()
  if (error || !data || data.sender_id !== userId || new Date(data.expires_at) <= new Date()) throw new Error('Link protetto non autorizzato')
  return data as { id: string; expires_at: string; expiry_days: number }
}

async function assertSecureCapacity(admin: Admin, threadId: string, userId: string, sizeBytes: number): Promise<void> {
  const plan = await activePlan(admin, userId)
  const limit = attachmentLimit(plan, 'secure')
  if (sizeBytes > limit) throw new Error(`Il piano consente allegati fino a ${Math.round(limit / 1024 / 1024)} MB per link protetto`)
  const { data: rows, error } = await admin.from('secure_attachments').select('size_bytes,plain_size_bytes').eq('thread_id', threadId)
  if (error) throw new Error('Spazio allegati non disponibile')
  const used = (rows ?? []).reduce((sum: number, row: any) => sum + Number(row.plain_size_bytes ?? row.size_bytes ?? 0), 0)
  if (used + sizeBytes > limit) throw new Error('Il totale degli allegati supera il limite del piano')
}

export const beginSecureAttachment = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((data: unknown) => secureBeginSchema.parse(data))
  .handler(async ({ data, context }) => {
    const userId = context.userId as string
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const thread = await ownedSecureThread(supabaseAdmin, userId, data.threadId)
    const plan = await activePlan(supabaseAdmin, userId)
    const limit = attachmentLimit(plan, 'secure')
    if (data.sizeBytes > limit) throw new Error(`Il piano consente allegati fino a ${Math.round(limit / 1024 / 1024)} MB per link protetto`)
    const { count, error: countError } = await supabaseAdmin.from('secure_attachments').select('id', { count: 'exact', head: true }).eq('thread_id', data.threadId)
    if (countError || (count ?? 0) >= MAX_ATTACHMENT_COUNT) throw new Error('Limite allegati raggiunto')
    const { data: existing, error: existingError } = await supabaseAdmin.from('secure_attachments').select('size_bytes,plain_size_bytes').eq('thread_id', data.threadId)
    if (existingError) throw new Error('Spazio allegati non disponibile')
    const used = (existing ?? []).reduce((sum: number, row: any) => sum + Number(row.plain_size_bytes ?? row.size_bytes ?? 0), 0)
    if (used + data.sizeBytes > limit) throw new Error('Il totale degli allegati supera il limite del piano')
    const attachmentId = crypto.randomUUID()
    const expiryDays = isSecureLinkExpiryDays(Number(thread.expiry_days)) ? Number(thread.expiry_days) : DEFAULT_SECURE_LINK_EXPIRY_DAYS
    const key = attachmentKey(userId, attachmentId, expiryDays)
    const partCount = Math.max(1, Math.ceil(data.sizeBytes / ATTACHMENT_CHUNK_BYTES))
    const { uploadId: id } = await beginMultipart(key)
    return { attachmentId, uploadId: id, chunkSize: ATTACHMENT_CHUNK_BYTES, partCount, uploads: await partUrls(key, id, partCount), expiresAt: thread.expires_at }
  })

const completeSecureSchema = z.object({
  threadId: uuid,
  attachmentId: uuid,
  uploadId,
  sizeBytes: size,
  chunkCount: z.number().int().min(1).max(MAX_ATTACHMENT_PARTS),
  noncePrefix,
  iv: z.string().min(1).max(64),
  encryptedMetadata,
  parts: z.array(partSchema).min(1).max(MAX_ATTACHMENT_PARTS),
})
export const completeSecureAttachment = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((data: unknown) => completeSecureSchema.parse(data))
  .handler(async ({ data, context }) => {
    const userId = context.userId as string
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const thread = await ownedSecureThread(supabaseAdmin, userId, data.threadId)
    await assertSecureCapacity(supabaseAdmin, data.threadId, userId, data.sizeBytes)
    const expectedChunks = Math.max(1, Math.ceil(data.sizeBytes / ATTACHMENT_CHUNK_BYTES))
    if (data.chunkCount !== expectedChunks || data.parts.length !== expectedChunks || data.parts.some((p, i) => p.partNumber !== i + 1)) throw new Error('Parti allegato non valide')
    const expiryDays = isSecureLinkExpiryDays(Number(thread.expiry_days)) ? Number(thread.expiry_days) : DEFAULT_SECURE_LINK_EXPIRY_DAYS
    const key = attachmentKey(userId, data.attachmentId, expiryDays)
    const actual = await completeMultipart(key, data.uploadId, data.parts)
    if (actual !== data.sizeBytes + expectedChunks * 16) {
      await removeCompletedObject(key)
      throw new Error('Dimensione del file cifrato non valida')
    }
    const { error } = await supabaseAdmin.from('secure_attachments').insert({
      id: data.attachmentId,
      thread_id: data.threadId,
      owner_id: userId,
      storage_path: `${S3_ATTACHMENT_PREFIX}${key}`,
      size_bytes: actual,
      plain_size_bytes: data.sizeBytes,
      iv: data.iv,
      encrypted_metadata: data.encryptedMetadata,
      nonce_prefix: data.noncePrefix,
      chunk_count: data.chunkCount,
      expires_at: thread.expires_at,
    } as any)
    if (error) {
      await removeCompletedObject(key)
      throw new Error('Impossibile salvare allegato')
    }
    return { error: null, attachmentId: data.attachmentId }
  })
