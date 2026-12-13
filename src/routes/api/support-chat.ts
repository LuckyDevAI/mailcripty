import { createFileRoute } from '@tanstack/react-router'
import { GatewayError, streamChatCompletion } from '@lovable.dev/ai-gateway'
import { authorizeSupport, readSupportJson, signSupport, supportCaller, supportChatSchema, supportOriginAllowed, trustedSupportMessages } from '@/lib/support-chat-security.server'
import { SUPPORT_PROMPT } from '@/lib/support-chat-prompt.server'

export async function handleSupportChat(request: Request) {
  const fail = (error: string, status: number) => Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } })
  if (!supportOriginAllowed(request)) return fail('verify', 403)
  let raw: unknown
  try { raw = await readSupportJson(request, 100000) } catch { return fail('invalid', 400) }
  const parsed = supportChatSchema.safeParse(raw)
  if (!parsed.success) return fail('invalid', 400)
  try {
    const userId = await supportCaller(request)
    const grant = await authorizeSupport(request, parsed.data, userId)
    if (!grant.ok) return fail(grant.error, grant.status)
    const messages = trustedSupportMessages(grant.key, parsed.data.messages)
    if (messages.at(-1)?.role !== 'user') return fail('invalid', 400)
    const stream = await streamChatCompletion({ model: 'google/gemini-3.7-flash', messages: [{ role: 'system', content: `${SUPPORT_PROMPT}\nLingua interfaccia: ${parsed.data.lang}` }, ...messages.map(m => ({ role: m.role, content: m.content }))] })
    const encoder = new TextEncoder()
    const output = new ReadableStream({ async start(controller) {
      const emit = (data: object) => controller.enqueue(encoder.encode(JSON.stringify(data) + '\n'))
      let reply = ''
      try {
        for await (const event of stream) { if ('choices' in event) { const text = event.choices?.[0]?.delta?.content; if (text) { reply += text; emit({ progress: true }) } } }
        // Email support addresses are never displayed, even if generated despite instructions.
        reply = reply.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '/contatti')
        emit({ reply, sig: signSupport(grant.key, `reply:${reply}`), session: grant.session })
      } catch (error) { console.error('support-chat stream', error instanceof GatewayError ? error.code : 'failed'); emit({ error: 'unavailable' }) }
      finally { controller.close() }
    } })
    return new Response(output, { headers: { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof Error && error.message === 'auth') return fail('verify', 401)
    console.error('support-chat', error instanceof GatewayError ? error.code : 'failed')
    return fail('unavailable', error instanceof GatewayError && error.httpStatus === 429 ? 429 : 503)
  }
}
export const Route = createFileRoute('/api/support-chat')({ server: { handlers: { POST: ({ request }) => handleSupportChat(request) } } })
