import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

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


// Alcuni provider consegnano il corpo ancora codificato (base64 / quoted-printable)
// oppure in HTML: qui lo riportiamo sempre a testo leggibile.
const stripHtml = (s: string) =>
  s
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

function decodeBase64Utf8(input: string) {
  const clean = input.replace(/[^A-Za-z0-9+/=]/g, '')
  const bin = atob(clean)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new TextDecoder('utf-8').decode(bytes)
}

function decodeQuotedPrintable(input: string) {
  const joined = input.replace(/=\r?\n/g, '')
  const bytes: number[] = []
  for (let i = 0; i < joined.length; i++) {
    if (joined[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(joined.slice(i + 1, i + 3))) {
      bytes.push(parseInt(joined.slice(i + 1, i + 3), 16))
      i += 2
    } else {
      bytes.push(joined.charCodeAt(i) & 0xff)
    }
  }
  return new TextDecoder('utf-8').decode(new Uint8Array(bytes))
}

function readableBody(raw: string) {
  let text = raw
  const compact = text.replace(/\s+/g, '')
  const looksBase64 = compact.length > 80 && /^[A-Za-z0-9+/=]+$/.test(compact)
  if (looksBase64) {
    try {
      text = decodeBase64Utf8(compact)
    } catch {
      /* lasciamo il testo originale */
    }
  } else if (/=[0-9A-Fa-f]{2}/.test(text) && /=\r?\n/.test(text)) {
    try {
      text = decodeQuotedPrintable(text)
    } catch {
      /* lasciamo il testo originale */
    }
  }
  return /<\/?[a-z][\s\S]*>/i.test(text) ? stripHtml(text) : text.trim()
}

// Oggetti come "=?UTF-8?B?...?=" vanno riportati a testo normale.
function decodeMimeWords(input: string) {
  return input.replace(/=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g, (_m, _cs, enc, data) => {
    try {
      return String(enc).toLowerCase() === 'b'
        ? decodeBase64Utf8(data)
        : decodeQuotedPrintable(String(data).replace(/_/g, ' '))
    } catch {
      return _m
    }
  })
}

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

        const subject = decodeMimeWords(parsed.subject)
        const bodyText = readableBody(parsed.text)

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
            sample: `${parsed.subject}\n${parsed.text}`.slice(0, 1000),
            embedding: verdict.embedding as unknown as string,
          } as never)
        }

        return Response.json({ ok: true })
      },
    },
  },
})
