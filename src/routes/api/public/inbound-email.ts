import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import PostalMime from 'postal-mime'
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
  rawMime: z.string().max(48_000_000).optional().default(''),
  attachments: z
    .array(
      z.object({
        filename: z.string().max(255),
        mime: z.string().max(255),
        data: z.string().max(36_000_000),
      }),
    )
    .max(20)
    .optional()
    .default([]),
})

const b64ToBytes = (b64: string) => {
  const bin = atob(b64.replace(/[^A-Za-z0-9+/=]/g, ''))
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

type InboundAttachment = { filename: string; mime: string; data: string; contentId?: string | undefined }

function attachmentContentToBytes(content: string | ArrayBuffer | Uint8Array): Uint8Array {
  if (typeof content === 'string') return new TextEncoder().encode(content)
  if (content instanceof Uint8Array) return content
  return new Uint8Array(content)
}

async function parseRawMime(rawMime: string): Promise<{
  from: string
  subject: string
  text: string
  html: string
  attachments: InboundAttachment[]
}> {
  if (!rawMime) return { from: '', subject: '', text: '', html: '', attachments: [] }
  const email = await PostalMime.parse(b64ToBytes(rawMime))
  // Il mittente SMTP (Return-Path) può essere un indirizzo tecnico bounce+…:
  // il campo Da e le risposte devono usare il From visibile nel MIME.
  const headerFrom = addressOnly(email.from?.address ?? '')
  const from = z.email().safeParse(headerFrom).success ? headerFrom : ''
  const htmlText = email.html ? extractMimeText(`Content-Type: text/html\n\n${email.html}`) : ''
  let text = normalizeIncomingMailBody(htmlText || email.text || '')
  // Link di disiscrizione dall'intestazione List-Unsubscribe (solo HTTP/HTTPS):
  // molti mittenti lo omettono dal testo o lo mettono in un link non recuperabile.
  const listUnsub = email.headers.find((h) => h.key.toLowerCase() === 'list-unsubscribe')?.value ?? ''
  const unsubUrl = listUnsub.match(/<(https?:\/\/[^>\s]+)>/i)?.[1]
  if (unsubUrl && !text.includes(unsubUrl)) {
    text = `${text}\n\nAnnulla iscrizione (Unsubscribe): ${unsubUrl}`
  }
  const attachments = email.attachments.slice(0, 20).map((attachment, index) => ({
    filename: (attachment.filename || `allegato-${index + 1}`).slice(0, 255),
    mime: (attachment.mimeType || 'application/octet-stream').slice(0, 255),
    data: bytesToB64(attachmentContentToBytes(attachment.content)),
    contentId: attachment.contentId ? attachment.contentId.replace(/^<|>$/g, '').slice(0, 255) : undefined,
  }))
  return { from, subject: email.subject || '', text, html: (email.html || '').slice(0, 2_000_000), attachments }
}
const bytesToB64 = (bytes: Uint8Array) => {
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(bin)
}

/** Cifra un allegato con la chiave pubblica del destinatario (stesso formato del client). */
async function encryptForRecipient(data: Uint8Array, publicJwk: string) {
  const subtle = globalThis.crypto.subtle
  const aes = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12))
  const cipher = await subtle.encrypt({ name: 'AES-GCM', iv }, aes, data as unknown as ArrayBuffer)
  const rawAes = await subtle.exportKey('raw', aes)
  const pub = await subtle.importKey(
    'jwk',
    JSON.parse(publicJwk),
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    ['encrypt'],
  )
  const wrapped = await subtle.encrypt({ name: 'RSA-OAEP' }, pub, rawAes)
  return { cipher: new Uint8Array(cipher), iv: bytesToB64(iv), wrapped: bytesToB64(new Uint8Array(wrapped)) }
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

        let parsedMime = { from: '', subject: '', text: '', html: '', attachments: [] as InboundAttachment[] }
        if (parsed.rawMime) {
          try {
            parsedMime = await parseRawMime(parsed.rawMime)
          } catch (e) {
            console.error('inbound MIME parsing failed', e)
          }
        }
        const incomingAttachments = parsedMime.attachments.length > 0
          ? parsedMime.attachments
          : parsed.attachments
        const visibleFrom = parsedMime.from || parsed.from
        const subject = decodeMailSubject(parsedMime.subject || parsed.subject)
        // Se il Worker non ha decodificato il MIME (messaggio grezzo con più
        // parti o allegati), lo interpretiamo qui prima di salvare.
        const sourceText = parsedMime.text || parsed.text
        const rawText = looksLikeRawMime(sourceText)
          ? extractMimeText(sourceText)
          : sourceText
        const bodyText = normalizeIncomingMailBody(rawText)

        // Filtro antispam: non deve mai impedire la consegna.
        let verdict: Awaited<ReturnType<typeof import('@/lib/spam.server')['classifyIncoming']>> | null =
          null
        try {
          const { classifyIncoming } = await import('@/lib/spam.server')
          verdict = await classifyIncoming({
            userId: profile.id,
            sender: visibleFrom,
            subject,
            body: bodyText,
          })
        } catch (e) {
          console.error('spam classification failed', e)
        }

        // Filtri e regole automatiche dell'utente (non devono mai bloccare la consegna).
        let ruleUpdate: Record<string, unknown> = {}
        try {
          const { data: rules } = await supabaseAdmin
            .from('mail_rules')
            .select('*')
            .eq('user_id', profile.id)
            .eq('enabled', true)
            .order('created_at', { ascending: true })
          if (rules && rules.length > 0) {
            const { applyRules, effectToUpdate } = await import('@/lib/mail-rules')
            const effect = applyRules(rules as never, {
              from: visibleFrom,
              to: parsed.to,
              subject,
              body: bodyText,
              hasAttachments: incomingAttachments.length > 0,
            })
            if (effect) ruleUpdate = effectToUpdate(effect, new Date().toISOString())
          }
        } catch (e) {
          console.error('mail rules failed', e)
        }

        // Consegna a un singolo destinatario (titolare o manager di un alias condiviso):
        // HTML e allegati sono cifrati con la chiave pubblica di ciascuno.
        const ownerId = profile.id
        const deliver = async (targetId: string): Promise<{ inserted: { id: string } | null; failed: boolean }> => {
          // External mail remains labelled non-E2EE. Only its original HTML is
          // additionally protected at rest with the recipient's public key.
          let htmlEnvelope: { iv: string; ciphertext: string; encryptedAesKey: string } | null = null
          if (parsedMime.html) {
            try {
              const { data: htmlKey } = await supabaseAdmin.from('profiles').select('public_key_jwk').eq('id', targetId).maybeSingle()
              if (htmlKey?.public_key_jwk) {
                const encrypted = await encryptForRecipient(new TextEncoder().encode(parsedMime.html), htmlKey.public_key_jwk)
                htmlEnvelope = { iv: encrypted.iv, ciphertext: bytesToB64(encrypted.cipher), encryptedAesKey: encrypted.wrapped }
              }
            } catch {
              // Never fall back to storing unencrypted HTML or block text delivery.
              console.error('inbound HTML preservation unavailable')
            }
          }

          const { data: inserted, error } = await supabaseAdmin
            .from('messages')
            .insert({
              sender_id: null,
              recipient_id: targetId,
              sender_email: visibleFrom,
              recipient_email: parsed.to,
              // Conserva separatamente il mittente SMTP per diagnosi e rimbalzi.
              external_address: parsed.from,
              direction: 'inbound',
              is_encrypted: false,
              plain_subject: subject || '(nessun oggetto)',
              plain_body: bodyText || '',
              html_envelope: htmlEnvelope,

              spam_score: verdict?.score ?? null,
              spam_reason: verdict?.reason || null,
              is_spam: verdict?.isSpam ?? false,
              has_attachments: incomingAttachments.length > 0,
              ...(targetId === ownerId ? ruleUpdate : {}),
            } as never)
            .select('id')
            .maybeSingle()

          if (error) {
            console.error('inbound-email insert failed', error.message)
            return { inserted: null, failed: true }
          }

          // Allegati: cifrati subito con la chiave pubblica del destinatario.
          if (inserted && incomingAttachments.length > 0) {
            const { data: keyRow } = await supabaseAdmin
              .from('profiles')
              .select('public_key_jwk')
              .eq('id', targetId)
              .maybeSingle()
            const jwk = (keyRow as { public_key_jwk: string | null } | null)?.public_key_jwk
            let total = 0
            for (const att of incomingAttachments) {
              try {
                if (!jwk) {
                  console.error('inbound attachment skipped: recipient public key unavailable')
                  break
                }
                if (isBlockedAttachment(att.filename, att.mime)) {
                  console.warn('inbound attachment blocked: executable type')
                  continue
                }
                const bytes = b64ToBytes(att.data)
                total += bytes.byteLength
                if (total > 25 * 1024 * 1024) break
                const enc = await encryptForRecipient(bytes, jwk)
                const path = `${targetId}/${crypto.randomUUID()}`
                const { error: upErr } = await supabaseAdmin.storage
                  .from('attachments')
                  .upload(path, new Blob([enc.cipher as unknown as ArrayBuffer]), { contentType: 'application/octet-stream' })
                if (upErr) {
                  console.error('inbound attachment upload failed', upErr.message)
                  continue
                }
                const { error: attachmentError } = await supabaseAdmin.from('attachments').insert({
                  message_id: (inserted as { id: string }).id,
                  owner_id: targetId,
                  recipient_id: targetId,
                  storage_path: path,
                  filename: att.filename || 'allegato',
                  mime_type: att.mime || 'application/octet-stream',
                  size_bytes: enc.cipher.byteLength,
                  iv: enc.iv,
                  key_for_recipient: enc.wrapped,
                  key_for_sender: enc.wrapped,
                  content_id: ('contentId' in att ? att.contentId : undefined) ?? null,
                } as never)
                if (attachmentError) {
                  console.error('inbound attachment metadata failed', attachmentError.message)
                }
              } catch (e) {
                console.error('inbound attachment failed', e)
              }
            }
          }
          return { inserted: inserted as { id: string } | null, failed: false }
        }

        const primary = await deliver(ownerId)
        if (primary.failed) return Response.json({ error: 'Storage failed' }, { status: 500 })
        const inserted = primary.inserted

        // Alias condiviso: ogni manager assegnato (e il titolare) riceve la sua copia cifrata.
        try {
          const { sharedAliasGroup, groupMembers } = await import('@/lib/shared-aliases.server')
          const group = await sharedAliasGroup(supabaseAdmin, parsed.to)
          if (group) {
            for (const member of groupMembers(group)) {
              if (member !== ownerId) await deliver(member)
            }
          }
        } catch (e) {
          console.error('shared alias delivery failed', e)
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

const BLOCKED_EXT = /\.(exe|scr|com|bat|cmd|pif|msi|msp|cpl|vbs|vbe|js|jse|wsf|wsh|hta|ps1|psm1|jar|lnk|reg|dll|sys|apk|app|dmg|pkg|iso|img|vhd|vhdx|chm|scf|application|gadget|msc|appx|msix)$/i
const BLOCKED_MIME = /(x-msdownload|x-msdos-program|x-ms-installer|x-executable|x-sh|x-bat|vnd\.microsoft\.portable-executable|java-archive|x-ms-shortcut|vnd\.android\.package-archive|hta)/i
function isBlockedAttachment(filename?: string | null, mime?: string | null) {
  return BLOCKED_EXT.test((filename ?? '').trim()) || BLOCKED_MIME.test(mime ?? '')
}
