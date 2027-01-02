import { createFileRoute } from '@tanstack/react-router'
import { attachmentObjectKey } from '@/lib/attachment-storage'
import { encryptedChunkRange } from '@/lib/attachment-chunks'

async function downloadSecureAttachment(request: Request): Promise<Response> {
  const tokenHash = request.headers.get('x-secure-token-hash')
  const otpHash = request.headers.get('x-secure-otp-hash')
  if (!tokenHash || !otpHash || !/^[a-f0-9]{64}$/i.test(tokenHash) || !/^[a-f0-9]{64}$/i.test(otpHash)) {
    return new Response('Accesso richiesto', { status: 401 })
  }
  const id = new URL(request.url).searchParams.get('id')
  const partValue = new URL(request.url).searchParams.get('part')
  const part = Number(partValue)
  if (!id || !/^[0-9a-f-]{36}$/i.test(id) || !Number.isInteger(part) || part < 0) return new Response('Allegato non valido', { status: 400 })
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const { data: thread, error: threadError } = await supabaseAdmin
    .from('secure_threads')
    .select('id,sender_id,token_hash,otp_hash,expires_at')
    .eq('token_hash', tokenHash)
    .maybeSingle()
  if (threadError || !thread || thread.otp_hash !== otpHash || new Date(thread.expires_at as string) <= new Date()) {
    return new Response('Allegato non disponibile', { status: 404 })
  }
  const { data: moderation } = await supabaseAdmin.from('account_moderation').select('suspended').eq('user_id', thread.sender_id).maybeSingle()
  if (moderation?.suspended) return new Response('Allegato non disponibile', { status: 404 })
  const { data: row, error } = await supabaseAdmin
    .from('secure_attachments')
    .select('id,thread_id,storage_path,size_bytes,chunk_count,expires_at')
    .eq('id', id)
    .eq('thread_id', thread.id)
    .single()
  if (error || !row || new Date(row.expires_at as string) <= new Date()) return new Response('Allegato non disponibile', { status: 404 })
  const object = attachmentObjectKey(row.storage_path as string)
  if (!object) return new Response('Allegato non disponibile', { status: 404 })
  const bounds = encryptedChunkRange(Number(row.size_bytes), Number(row.chunk_count), part)
  const { s3Request } = await import('@/lib/hetzner-s3.server')
  const response = await s3Request('GET', object, undefined, { range: `bytes=${bounds.start}-${bounds.end}` })
  return new Response(response.body, {
    headers: { 'content-type': 'application/octet-stream', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' },
  })
}

export const Route = createFileRoute('/api/secure-attachment')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          return await downloadSecureAttachment(request)
        } catch {
          return new Response('Allegato temporaneamente non disponibile', { status: 503, headers: { 'cache-control': 'no-store' } })
        }
      },
    },
  },
})
