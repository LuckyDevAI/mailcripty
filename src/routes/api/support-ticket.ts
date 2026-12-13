import { createFileRoute } from '@tanstack/react-router'
import { authorizeSupport, readSupportJson, supportCaller, supportOriginAllowed } from '@/lib/support-chat-security.server'
import { supportTicketSchema } from '@/lib/support-ticket'
export const Route = createFileRoute('/api/support-ticket')({ server: { handlers: { POST: async ({ request }) => {
  const fail = (status: number) => Response.json({ ok: false }, { status, headers: { 'Cache-Control': 'no-store' } })
  if (!supportOriginAllowed(request)) return fail(403)
  try {
    const parsed = supportTicketSchema.safeParse(await readSupportJson(request, 24000))
    if (!parsed.success || parsed.data.company_website) return fail(400)
    const data = parsed.data
    const userId = await supportCaller(request)
    // Tickets always require a fresh anti-robot check, including signed-in callers.
    const grant = await authorizeSupport(request, { token: data.token }, null, 'ticket')
    if (!grant.ok) return fail(grant.status)
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { data: ticket, error } = await supabaseAdmin.from('support_tickets').insert({ user_id: userId, sender_name: data.name, reply_contact: data.email, category: data.topic, subject: data.subject, message: data.message, lang: data.lang }).select('id').single()
    if (error || !ticket) return fail(503)
    try {
      const { sendTemplateEmail } = await import('@/lib/email-templates/send-email')
      await sendTemplateEmail('contact', 'info@mailcripty.com', { templateData: { name: data.name, email: data.email, topic: data.topic, message: `${data.subject}\n\n${data.message}`, lang: data.lang }, replyTo: data.email, idempotencyKey: `support-ticket-${ticket.id}` })
    } catch { console.error('Support ticket notification failed; ticket retained') }
    return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
  } catch { return fail(400) }
} } } })
