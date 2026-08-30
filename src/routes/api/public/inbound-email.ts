import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

// Endpoint per la posta in ENTRATA da mittenti esterni (es. Cloudflare Email Routing).
// Il chiamante deve presentare l'header x-mailcripty-secret con INBOUND_EMAIL_SECRET.

const payloadSchema = z.object({
  to: z.string().trim().toLowerCase().email().max(255),
  from: z.string().trim().toLowerCase().max(255),
  subject: z.string().trim().max(300).optional().default(''),
  text: z.string().max(200000).optional().default(''),
})

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export const Route = createFileRoute('/api/public/inbound-email')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env['INBOUND_EMAIL_SECRET']
        const provided = request.headers.get('x-mailcripty-secret') ?? ''
        if (!secret || !safeEqual(provided, secret)) {
          return new Response('Unauthorized', { status: 401 })
        }

        let parsed
        try {
          parsed = payloadSchema.parse(await request.json())
        } catch {
          return Response.json({ error: 'Invalid payload' }, { status: 400 })
        }

        const { supabaseAdmin } = await import('@/integrations/supabase/client.server')

        let { data: profile } = await supabaseAdmin
          .from('profiles')
          .select('id, email, mailcripty_address')
          .or(`mailcripty_address.eq.${parsed.to},email.eq.${parsed.to}`)
          .maybeSingle()

        if (!profile) {
          // L'indirizzo può essere uno dei 4 alias dell'account.
          const { data: alias } = await supabaseAdmin
            .from('user_aliases')
            .select('user_id')
            .eq('address', parsed.to)
            .maybeSingle()
          if (alias) {
            const { data: owner } = await supabaseAdmin
              .from('profiles')
              .select('id, email, mailcripty_address')
              .eq('id', alias.user_id)
              .maybeSingle()
            profile = owner
          }
        }

        if (!profile) {
          return Response.json({ error: 'Recipient unknown' }, { status: 404 })
        }

        const { error } = await supabaseAdmin.from('messages').insert({
          sender_id: null,
          recipient_id: profile.id,
          sender_email: parsed.from,
          recipient_email: parsed.to,
          external_address: parsed.from,
          direction: 'inbound',
          is_encrypted: false,
          plain_subject: parsed.subject || '(nessun oggetto)',
          plain_body: parsed.text || '',
        } as never)

        if (error) {
          console.error('inbound-email insert failed', error.message)
          return Response.json({ error: 'Storage failed' }, { status: 500 })
        }

        return Response.json({ ok: true })
      },
    },
  },
})
