import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/integrations/supabase/types'
import { assertMfaSession } from '@/lib/mfa-session'
import { attachmentObjectKey, canReadAttachment } from '@/lib/attachment-storage'
import { s3Request } from '@/lib/hetzner-s3.server'
import { encryptedChunkRange } from '@/lib/attachment-chunks'

export async function downloadStoredAttachment(request: Request): Promise<Response> {
  const token = request.headers.get('authorization')
  if (!token?.startsWith('Bearer ')) return new Response('Accesso richiesto', { status: 401 })
  const url = process.env['SUPABASE_URL'], key = process.env['SUPABASE_PUBLISHABLE_KEY']
  if (!url || !key) return new Response('Servizio non disponibile', { status: 503 })
  const client = createClient<Database>(url, key, { global: { headers: { Authorization: token } }, auth: { persistSession: false, autoRefreshToken: false } })
  const { data, error } = await client.auth.getClaims(token.slice(7))
  if (error || !data?.claims?.sub) return new Response('Accesso richiesto', { status: 401 })
  try { await assertMfaSession(client) } catch { return new Response('Verifica richiesta', { status: 403 }) }
  const { data: moderation, error: moderationError } = await client.from('account_moderation').select('suspended').eq('user_id', data.claims.sub).maybeSingle()
  if (moderationError || moderation?.suspended) return new Response('Accesso negato', { status: 403 })
  const id = new URL(request.url).searchParams.get('id')
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return new Response('Allegato non valido', { status: 400 })
  const { data: row, error: rowError } = await client.from('attachments').select('owner_id,recipient_id,storage_path,encryption_version,nonce_prefix,chunk_count,size_bytes').eq('id', id).single()
  if (rowError || !row || !canReadAttachment(row, data.claims.sub)) return new Response('Allegato non disponibile', { status: 404 })
  const object = attachmentObjectKey(row.storage_path)
  if (!object) return new Response('Allegato non disponibile', { status: 404 })
  const partValue = new URL(request.url).searchParams.get('part')
  let range: string | undefined
  if (partValue !== null) {
    const part = Number(partValue)
    if (!Number.isInteger(part) || part < 0 || row.encryption_version !== 2 || !row.chunk_count) return new Response('Blocco non valido', { status: 400 })
    const bounds = encryptedChunkRange(Number(row.size_bytes), Number(row.chunk_count), part)
    range = `bytes=${bounds.start}-${bounds.end}`
  }
  const response = await s3Request('GET', object, undefined, { ...(range ? { range } : {}) })
  return new Response(response.body, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } })
}
