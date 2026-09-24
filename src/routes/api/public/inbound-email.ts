import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import {
  decodeMailSubject,
  extractMimeText,
  looksLikeRawMime,
  normalizeIncomingMailBody,
} from '@/lib/mail-content'

// Endpoint per la posta in ENTRATA da mittenti esterni (es. Cloudflare Email Routing).
// Il chiamante deve presentare l'header x-mailcripty-secret con INBOUND_EMAIL_SECRET.

// Alcuni provider inviano "Nome <indirizzo@dominio>": estraiamo sempre l'indirizzo.
const addressOnly = (value: string) => {
  const match = value.match(/<([^>]+)>/)
  return (match?.[1] ?? value).trim().toLowerCase()
}

const payloadSchema = z.object({
  to: z.string().trim().max(320).transform(addressOnly).pipe(z.string().email()),
  from: z.string().trim().max(320).transform(addressOnly),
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

        // Risoluzione con regole stile Gmail: su @mailcripty.com i punti non contano.
        let profile: { id: string; email: string; mailcripty_address: string | null } | null = null
        const { data: resolvedId } = await supabaseAdmin.rpc(
          'resolve_inbound_recipient' as never,
          { _address: parsed.to } as never,
        )
        if (resolvedId) {
          const { data: owner } = await supabaseAdmin
            .from('profiles')
            .select('id, email, mailcripty_address')
            .eq('id', resolvedId as unknown as string)
            .maybeSingle()
          profile = owner
        }

        if (!profile) {
          // L'indirizzo può essere uno dei 4 alias dell'account.
          const { data: alias } = await supabaseAdmin
            .from('user_aliases')
            .select('user_id')
            .eq('address', parsed.to)
            .eq('is_active', true)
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
          // Indirizzo su dominio aziendale attivo (membro approvato).
          const { data: member } = await supabaseAdmin
            .from('org_members')
            .select('user_id, org_id')
            .eq('address', parsed.to)
            .eq('status', 'active')
            .maybeSingle()
          if (member) {
            const { data: dom } = await supabaseAdmin
              .from('org_domains')
              .select('id')
              .eq('org_id', member.org_id)
              .eq('status', 'active')
              .eq('domain', parsed.to.split('@')[1] ?? '')
              .maybeSingle()
            if (dom) {
              const { data: owner } = await supabaseAdmin
                .from('profiles')
                .select('id, email, mailcripty_address')
                .eq('id', member.user_id)
                .maybeSingle()
              profile = owner
            }
          }
        }

        if (!profile) {
          // Catch-all del dominio aziendale: qualunque indirizzo su un dominio
          // attivo viene consegnato al titolare dell'organizzazione.
          const domain = parsed.to.split('@')[1] ?? ''
          const { data: orgDomain } = await supabaseAdmin
            .from('org_domains')
            .select('org_id')
            .eq('domain', domain)
            .eq('status', 'active')
            .maybeSingle()
          if (orgDomain) {
            const { data: org } = await supabaseAdmin
              .from('organizations')
              .select('owner_user_id')
              .eq('id', orgDomain.org_id)
              .maybeSingle()
            if (org?.owner_user_id) {
              const { data: owner } = await supabaseAdmin
                .from('profiles')
                .select('id, email, mailcripty_address')
                .eq('id', org.owner_user_id)
                .maybeSingle()
              profile = owner
            }
          }
        }

        if (!profile) {
          return Response.json({ error: 'Recipient unknown' }, { status: 404 })
        }

        const subject = decodeMailSubject(parsed.subject)
        // Se il Worker non ha decodificato il MIME (messaggio grezzo con più
        // parti o allegati), lo interpretiamo qui prima di salvare.
        const rawText = looksLikeRawMime(parsed.text)
          ? extractMimeText(parsed.text)
          : parsed.text
        const bodyText = normalizeIncomingMailBody(rawText)

        // Filtro antispam: non deve mai impedire la consegna.
        let verdict: Awaited<ReturnType<typeof import('@/lib/spam.server')['classifyIncoming']>> | null =
          null
        try {
          const { classifyIncoming } = await import('@/lib/spam.server')
          verdict = await classifyIncoming({
            userId: profile.id,
            sender: parsed.from,
            subject,
            body: bodyText,
          })
        } catch (e) {
          console.error('spam classification failed', e)
        }

        const { data: inserted, error } = await supabaseAdmin
          .from('messages')
          .insert({
            sender_id: null,
            recipient_id: profile.id,
            sender_email: parsed.from,
            recipient_email: parsed.to,
            external_address: parsed.from,
            direction: 'inbound',
            is_encrypted: false,
            plain_subject: subject || '(nessun oggetto)',
            plain_body: bodyText || '',

            spam_score: verdict?.score ?? null,
            spam_reason: verdict?.reason || null,
            is_spam: verdict?.isSpam ?? false,
          } as never)
          .select('id')
          .maybeSingle()

        if (error) {
          console.error('inbound-email insert failed', error.message)
          return Response.json({ error: 'Storage failed' }, { status: 500 })
        }

        // Impronta semantica della campagna spam, per riconoscere i cloni futuri.
        if (verdict?.isSpam && verdict.embedding && inserted) {
          await supabaseAdmin.from('spam_signatures').insert({
            sample: `${subject}\n${bodyText}`.slice(0, 1000),
            embedding: verdict.embedding as unknown as string,
          } as never)
        }

        return Response.json({ ok: true })
      },
    },
  },
})
