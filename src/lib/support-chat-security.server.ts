import { createHmac, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import { LANGUAGE_CODES } from '@/lib/languages'
import { clientIpFrom, verifyTurnstile } from '@/lib/turnstile.server'

export const supportChatSchema = z.object({
  messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(4000), sig: z.string().max(128).optional() })).min(1).max(100),
  token: z.string().max(4096).optional(), session: z.string().max(200).optional(),
  lang: z.string().refine(v => LANGUAGE_CODES.includes(v as typeof LANGUAGE_CODES[number])).default('it'),
}).refine(v => v.messages.reduce((n, m) => n + m.content.length, 0) <= 60000)
export function signSupport(key: string, text: string) { return createHmac('sha256', `support-chat:${key}`).update(text).digest('hex') }
function equal(a: string, b: string) { const x = Buffer.from(a); const y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y) }
export function issueSupportSession(key: string, caller: string, now = Date.now()) { const exp = now + 1800000; return `${exp}.${signSupport(key, `session:${caller}:${exp}`)}` }
export function validSupportSession(key: string, caller: string, session: string | undefined, now = Date.now()) {
  const parts = session?.split('.') ?? []; const exp = Number(parts[0]); const sig = parts[1];
  return parts.length === 2 && Number.isFinite(exp) && exp > now && exp <= now + 1800000 && !!sig && equal(sig, signSupport(key, `session:${caller}:${exp}`))
}
export function trustedSupportMessages(key: string, messages: z.infer<typeof supportChatSchema>['messages']) {
  return messages.filter(m => m.role === 'user' || (!!m.sig && equal(m.sig, signSupport(key, `reply:${m.content}`))))
}
export function supportOriginAllowed(request: Request) { const origin = request.headers.get('origin'); return !origin || origin === new URL(request.url).origin }
/** Bound bytes even when an untrusted caller omits Content-Length. */
export async function readSupportJson(request: Request, maxBytes: number): Promise<unknown> {
  if (Number(request.headers.get('content-length') ?? 0) > maxBytes || !request.body) throw new Error('invalid')
  const reader = request.body.getReader(); const decoder = new TextDecoder(); let size = 0; let text = ''
  try {
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) break
      size += chunk.value.byteLength
      if (size > maxBytes) { await reader.cancel(); throw new Error('invalid') }
      text += decoder.decode(chunk.value, { stream: true })
    }
    return JSON.parse(text + decoder.decode())
  } finally { reader.releaseLock() }
}
export async function supportCaller(request: Request) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const auth = request.headers.get('authorization')
  if (!auth) return null
  if (!auth.startsWith('Bearer ')) throw new Error('auth')
  const { data, error } = await supabaseAdmin.auth.getUser(auth.slice(7))
  if (error || !data.user) throw new Error('auth')
  return data.user.id
}
export async function authorizeSupport(request: Request, body: {token?: string | undefined; session?: string | undefined}, userId: string | null, purpose = 'chat') {
  const key = process.env['TURNSTILE_SECRET_KEY']
  if (!key) return { ok: false as const, status: 503, error: 'unavailable' }
  const caller = signSupport(key, `${purpose}:${userId ?? clientIpFrom(request) ?? 'unknown'}`)
  let session = body.session
  if (!userId && !validSupportSession(key, caller, session)) {
    const verdict = await verifyTurnstile(body.token, clientIpFrom(request), request.headers.get('host'))
    if (!verdict.ok || verdict.skipped) return { ok: false as const, status: 403, error: 'verify' }
    session = issueSupportSession(key, caller)
  }
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const { data, error } = await supabaseAdmin.rpc('consume_support_request', { p_caller_hash: caller, p_limit: purpose === 'ticket' ? 3 : userId ? 30 : 15 })
  if (error || data !== true) return { ok: false as const, status: error ? 503 : 429, error: 'unavailable' }
  return { ok: true as const, key, session: session ?? '' }
}
