import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { S3_ATTACHMENT_PREFIX, attachmentObjectKey } from '@/lib/attachment-storage'
import PostalMime from 'postal-mime'
import {
  decodeMailSubject,
  extractMimeText,
  looksLikeRawMime,
  normalizeIncomingMailBody,
} from '@/lib/mail-content'
import {
  classifyInsertError,
  exceedsAttachmentLimits,
  inboundDedupKey,
  inboundRowState,
  sha256Hex,
  undeliveredNotice,
  withHtmlNotice,
  type DeliveryOutcome,
  type InboundRowState,
  type UndeliveredAttachment,
} from '@/lib/inbound-delivery'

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
  messageId: z.string().max(998).optional().default(''),
  attachments: z
    .array(
      z.object({
        filename: z.string().max(255),
        mime: z.string().max(255),
        data: z.string().max(36_000_000),
      }),
    )
    .max(100)
    .optional()
    .default([]),
})

const b64ToBytes = (b64: string) => {
  const bin = atob(b64.replace(/[^A-Za-z0-9+/=]/g, ''))
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/** `bytes` nullo: il contenuto non è decodificabile nel messaggio originale. */
type InboundAttachment = { filename: string; mime: string; bytes: Uint8Array | null; contentId?: string | undefined }
type Admin = (typeof import('@/integrations/supabase/client.server'))['supabaseAdmin']
type RecipientProfile = { id: string; email: string; mailcripty_address: string | null }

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
  messageId: string
  date: string
  attachments: InboundAttachment[]
}> {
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
  // Nessun taglio qui: il numero reale serve al controllo dei limiti.
  const attachments = email.attachments.map((attachment, index) => ({
    filename: (attachment.filename || `allegato-${index + 1}`).slice(0, 255),
    mime: (attachment.mimeType || 'application/octet-stream').slice(0, 255),
    bytes: attachmentContentToBytes(attachment.content),
    contentId: attachment.contentId ? attachment.contentId.replace(/^<|>$/g, '').slice(0, 255) : undefined,
  }))
  return { from, subject: email.subject || '', text, html: (email.html || '').slice(0, 2_000_000), messageId: email.messageId || '', date: email.date || '', attachments }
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


/** Errore di una query: va distinto da "non trovato", che è un esito valido. */
function must<T>(result: { data: T; error: unknown }): T {
  if (result.error) throw new Error('lookup failed')
  return result.data
}

/**
 * Trova la casella di un indirizzo. Lancia un errore se una query fallisce:
 * "sconosciuto" (null) vale solo quando tutte le ricerche sono riuscite.
 */
async function findRecipient(admin: Admin, address: string): Promise<RecipientProfile | null> {
  const profileById = async (id: string) =>
    must(await admin.from('profiles').select('id, email, mailcripty_address').eq('id', id).maybeSingle())

  // Risoluzione con regole stile Gmail: su @mailcripty.com i punti non contano.
  const resolvedId = must(
    await admin.rpc('resolve_inbound_recipient' as never, { _address: address } as never),
  ) as unknown as string | null
  if (resolvedId) {
    const owner = await profileById(resolvedId)
    if (owner) return owner
  }

  // L'indirizzo può essere uno degli alias dell'account.
  const alias = must(
    await admin.from('user_aliases').select('user_id').eq('address', address).eq('is_active', true).maybeSingle(),
  )
  if (alias) {
    const owner = await profileById(alias.user_id)
    if (owner) return owner
  }

  const domain = address.split('@')[1] ?? ''
  // Indirizzo su dominio aziendale attivo (membro approvato).
  const member = must(
    await admin.from('org_members').select('user_id, org_id').eq('address', address).eq('status', 'active').maybeSingle(),
  )
  if (member) {
    const dom = must(
      await admin.from('org_domains').select('id').eq('org_id', member.org_id).eq('status', 'active').eq('domain', domain).maybeSingle(),
    )
    if (dom) {
      const owner = await profileById(member.user_id)
      if (owner) return owner
    }
  }

  // Catch-all del dominio aziendale: qualunque indirizzo su un dominio
  // attivo viene consegnato al titolare dell'organizzazione.
  const orgDomain = must(
    await admin.from('org_domains').select('org_id').eq('domain', domain).eq('status', 'active').maybeSingle(),
  )
  if (orgDomain) {
    const org = must(await admin.from('organizations').select('owner_user_id').eq('id', orgDomain.org_id).maybeSingle())
    if (org?.owner_user_id) return profileById(org.owner_user_id)
  }
  return null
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

        // Un contenuto del tutto vuoto non è un'email: si rifiuta invece di salvare un messaggio vuoto.
        if (!parsed.rawMime && !parsed.text.trim() && !parsed.subject && parsed.attachments.length === 0) {
          return Response.json({ error: 'Empty message' }, { status: 400 })
        }

        const { supabaseAdmin } = await import('@/integrations/supabase/client.server')

        const retryLater = () =>
          Response.json({ error: 'Temporarily unavailable' }, { status: 503, headers: { 'retry-after': '60' } })

        // 404 solo se ogni ricerca è riuscita senza trovare la casella: un guasto
        // del database non deve far rimbalzare la posta di un destinatario valido.
        let profile: RecipientProfile | null
        try {
          profile = await findRecipient(supabaseAdmin, parsed.to)
        } catch {
          console.error('inbound recipient lookup failed')
          return retryLater()
        }
        if (!profile) {
          return Response.json({ error: 'Recipient unknown' }, { status: 404 })
        }

        // Un MIME che non si riesce ad analizzare non viene salvato come email
        // vuota: chi consegna riprova e, se il guasto persiste, il mittente è avvisato.
        let parsedMime: Awaited<ReturnType<typeof parseRawMime>> = {
          from: '', subject: '', text: '', html: '', messageId: '', date: '', attachments: [],
        }
        if (parsed.rawMime) {
          try {
            parsedMime = await parseRawMime(parsed.rawMime)
          } catch {
            console.error('inbound MIME parsing failed')
            return retryLater()
          }
        }
        const incomingAttachments: InboundAttachment[] = parsedMime.attachments.length > 0
          ? parsedMime.attachments
          : parsed.attachments.map((att) => {
              let bytes: Uint8Array | null = null
              try {
                bytes = b64ToBytes(att.data)
              } catch {
                bytes = null
              }
              return { filename: att.filename, mime: att.mime, bytes }
            })

        // Oltre i limiti l'email è rifiutata per intero: mai consegnata con allegati tagliati.
        const totalAttachmentBytes = incomingAttachments.reduce((sum, att) => sum + (att.bytes?.byteLength ?? 0), 0)
        if (exceedsAttachmentLimits(incomingAttachments.length, totalAttachmentBytes)) {
          return Response.json({ error: 'Attachments exceed the size or count limit' }, { status: 413 })
        }

        const visibleFrom = parsedMime.from || parsed.from
        const subject = decodeMailSubject(parsedMime.subject || parsed.subject)
        // Se il Worker non ha decodificato il MIME (messaggio grezzo con più
        // parti o allegati), lo interpretiamo qui prima di salvare.
        const sourceText = parsedMime.text || parsed.text
        const rawText = looksLikeRawMime(sourceText)
          ? extractMimeText(sourceText)
          : sourceText
        const bodyText = normalizeIncomingMailBody(rawText)

        // Allegati che non si possono consegnare (tipo bloccato, contenuto illeggibile):
        // il messaggio arriva comunque, con un avviso visibile al destinatario.
        const deliverable: (InboundAttachment & { bytes: Uint8Array })[] = []
        const undelivered: UndeliveredAttachment[] = []
        const attachmentDigests: string[] = []
        for (const att of incomingAttachments) {
          if (!att.bytes) {
            undelivered.push({ filename: att.filename, reason: 'unreadable' })
            attachmentDigests.push(`unreadable:${att.filename}`)
            continue
          }
          attachmentDigests.push(await sha256Hex(att.bytes))
          if (isBlockedAttachment(att.filename, att.mime)) {
            undelivered.push({ filename: att.filename, reason: 'blocked' })
          } else {
            deliverable.push({ ...att, bytes: att.bytes })
          }
        }
        const notice = undeliveredNotice(undelivered)
        const storedBody = notice ? `${notice.text}\n\n${bodyText}` : bodyText
        const storedHtml = notice ? withHtmlNotice(parsedMime.html, notice.html) : parsedMime.html

        // Un ritentativo non deve creare doppioni: ogni casella riconosce la consegna
        // dall'impronta di Message-ID, mittente, destinatario e contenuto.
        const dedupKey = await inboundDedupKey({
          messageId: parsedMime.messageId || parsed.messageId,
          from: visibleFrom,
          to: parsed.to,
          subject,
          date: parsedMime.date,
          text: bodyText,
          attachmentDigests,
        })
        const deliveryState = async (targetId: string): Promise<{ state: InboundRowState | 'error'; id?: string }> => {
          const { data, error } = await supabaseAdmin
            .from('messages')
            .select('id, created_at, inbound_completed_at')
            .eq('recipient_id', targetId)
            .eq('inbound_dedup_key', dedupKey)
            .limit(1)
          if (error) {
            console.error('inbound dedup lookup failed')
            return { state: 'error' }
          }
          const row = data?.[0]
          return row ? { state: inboundRowState(row, Date.now()), id: row.id } : { state: 'none' }
        }
        const primaryState = await deliveryState(profile.id)
        // Guasto del database o consegna ancora in corso: si riprova, senza doppioni.
        if (primaryState.state === 'error' || primaryState.state === 'pending') return retryLater()
        const primarySeen = primaryState.state === 'complete'

        // Filtro antispam: non deve mai impedire la consegna.
        let verdict: Awaited<ReturnType<typeof import('@/lib/spam.server')['classifyIncoming']>> | null =
          null
        if (!primarySeen) try {
          const { classifyIncoming } = await import('@/lib/spam.server')
          verdict = await classifyIncoming({
            userId: profile.id,
            recipient: parsed.to,
            sender: visibleFrom,
            subject,
            body: bodyText,
          })
        } catch (e) {
          console.error('spam classification failed', e)
        }

        // Filtri e regole automatiche dell'utente (non devono mai bloccare la consegna).
        let ruleUpdate: Record<string, unknown> = {}
        if (!primarySeen) try {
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
        // La consegna è tutto-o-niente: se un allegato non si riesce a cifrare o archiviare,
        // non resta alcun messaggio incompleto e chi consegna riceve 503 per riprovare.
        const ownerId = profile.id
        const removeObjects = async (paths: string[]) => {
          if (paths.length === 0) return
          const { s3Request } = await import('@/lib/hetzner-s3.server')
          for (const path of paths) {
            await s3Request('DELETE', path).catch(() => console.error('inbound attachment cleanup failed'))
          }
        }
        /** Rimuove una consegna (riga, allegati e file). False: va riprovato più tardi. */
        const removeDelivery = async (messageId: string, knownPaths: string[] = []): Promise<boolean> => {
          const { data: rows, error: listError } = await supabaseAdmin
            .from('attachments')
            .select('storage_path')
            .eq('message_id', messageId)
          if (listError) return false
          const paths = new Set(knownPaths)
          for (const row of rows ?? []) {
            try {
              const key = attachmentObjectKey(row.storage_path)
              if (key) paths.add(key)
            } catch {
              console.error('inbound cleanup: unexpected attachment path')
            }
          }
          const { error: attachmentsError } = await supabaseAdmin.from('attachments').delete().eq('message_id', messageId)
          if (attachmentsError) return false
          const { error: messageError } = await supabaseAdmin.from('messages').delete().eq('id', messageId)
          if (messageError) return false
          await removeObjects([...paths])
          return true
        }
        const deliver = async (targetId: string): Promise<DeliveryOutcome> => {
          const found = await deliveryState(targetId)
          if (found.state === 'complete') return 'duplicate'
          if (found.state === 'error' || found.state === 'pending') return 'transient'
          if (found.state === 'stale') {
            // Consegna abbandonata a metà: si elimina con i suoi file e si ripete da capo.
            if (!found.id || !(await removeDelivery(found.id))) {
              console.error('inbound stale delivery cleanup failed')
              return 'transient'
            }
          }

          let jwk: string | null = null
          if (storedHtml || deliverable.length > 0) {
            const { data: keyRow, error: keyError } = await supabaseAdmin
              .from('profiles')
              .select('public_key_jwk')
              .eq('id', targetId)
              .maybeSingle()
            if (keyError) {
              console.error('inbound recipient key lookup failed')
              return 'transient'
            }
            jwk = keyRow?.public_key_jwk ?? null
          }
          // Senza chiave pubblica gli allegati non si possono cifrare: non si salva
          // nulla e chi consegna riprova, invece di consegnare l'email senza allegati.
          if (deliverable.length > 0 && !jwk) {
            console.error('inbound delivery deferred: recipient public key unavailable')
            return 'transient'
          }

          // External mail remains labelled non-E2EE. Only its original HTML is
          // additionally protected at rest with the recipient's public key.
          let htmlEnvelope: { iv: string; ciphertext: string; encryptedAesKey: string } | null = null
          if (storedHtml && jwk) {
            try {
              const encrypted = await encryptForRecipient(new TextEncoder().encode(storedHtml), jwk)
              htmlEnvelope = { iv: encrypted.iv, ciphertext: bytesToB64(encrypted.cipher), encryptedAesKey: encrypted.wrapped }
            } catch {
              // Never fall back to storing unencrypted HTML or block text delivery.
              console.error('inbound HTML preservation unavailable')
            }
          }

          // Allegati: cifrati con la chiave pubblica del destinatario e archiviati
          // PRIMA di creare il messaggio, così la casella non mostra mai un'email monca.
          const uploaded: string[] = []
          const attachmentRows: Record<string, unknown>[] = []
          if (deliverable.length > 0 && jwk) {
            const { s3Request } = await import('@/lib/hetzner-s3.server')
            for (const att of deliverable) {
              const path = `${targetId}/${crypto.randomUUID()}`
              let enc: Awaited<ReturnType<typeof encryptForRecipient>>
              try {
                enc = await encryptForRecipient(att.bytes, jwk)
                await s3Request('PUT', path, enc.cipher)
              } catch {
                console.error('inbound attachment encryption or storage failed')
                await removeObjects(uploaded)
                return 'transient'
              }
              uploaded.push(path)
              attachmentRows.push({
                owner_id: targetId,
                recipient_id: targetId,
                storage_path: `${S3_ATTACHMENT_PREFIX}${path}`,
                filename: att.filename || 'allegato',
                mime_type: att.mime || 'application/octet-stream',
                size_bytes: enc.cipher.byteLength,
                iv: enc.iv,
                key_for_recipient: enc.wrapped,
                key_for_sender: enc.wrapped,
                content_id: att.contentId ?? null,
              })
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
              plain_body: storedBody || '',
              html_envelope: htmlEnvelope,
              inbound_dedup_key: dedupKey,
              // Resta incompleta finché messaggio e allegati non sono entrambi salvati.
              inbound_completed_at: null,

              spam_score: verdict?.score ?? null,
              spam_reason: verdict?.reason || null,
              is_spam: verdict?.isSpam ?? false,
              has_attachments: attachmentRows.length > 0,
              ...(targetId === ownerId ? ruleUpdate : {}),
            } as never)
            .select('id')
            .maybeSingle()

          const messageId = (inserted as { id: string } | null)?.id
          if (error || !messageId) {
            await removeObjects(uploaded)
            if (error?.code === '23505') {
              // Un altro tentativo della stessa email è arrivato prima: è un doppione
              // solo se quello ha completato, altrimenti si riprova più tardi.
              const other = await deliveryState(targetId)
              return other.state === 'complete' ? 'duplicate' : 'transient'
            }
            console.error('inbound-email insert failed', error?.code ?? 'no row')
            return classifyInsertError(error?.code)
          }

          if (attachmentRows.length > 0) {
            const { error: attachmentError } = await supabaseAdmin
              .from('attachments')
              .insert(attachmentRows.map((row) => ({ ...row, message_id: messageId })) as never)
            if (attachmentError) {
              console.error('inbound attachment metadata failed')
              if (!(await removeDelivery(messageId, uploaded))) console.error('inbound rollback failed')
              return 'transient'
            }
          }

          const { error: completeError } = await supabaseAdmin
            .from('messages')
            .update({ inbound_completed_at: new Date().toISOString() } as never)
            .eq('id', messageId)
          if (completeError) {
            console.error('inbound completion mark failed')
            if (!(await removeDelivery(messageId, uploaded))) console.error('inbound rollback failed')
            return 'transient'
          }
          return 'delivered'
        }

        const primary: DeliveryOutcome = primarySeen ? 'duplicate' : await deliver(ownerId)
        if (primary === 'transient') return retryLater()
        if (primary === 'permanent') {
          // Casella piena, sospesa o senza piano attivo: il mittente va avvisato.
          return Response.json({ error: 'Mailbox unavailable' }, { status: 507 })
        }

        // Alias condiviso: ogni manager assegnato (e il titolare) riceve la sua copia cifrata.
        // Se una copia non riesce, si risponde 503: al ritentativo le copie già
        // consegnate vengono riconosciute e saltate.
        let copiesPending = false
        try {
          const { sharedAliasGroup, groupMembers } = await import('@/lib/shared-aliases.server')
          const group = await sharedAliasGroup(supabaseAdmin, parsed.to)
          if (group) {
            for (const member of groupMembers(group)) {
              if (member === ownerId) continue
              const outcome = await deliver(member)
              if (outcome === 'transient') copiesPending = true
              if (outcome === 'permanent') console.error('shared alias copy refused by mailbox rules')
            }
          }
        } catch {
          console.error('shared alias delivery failed')
          copiesPending = true
        }

        // Impronta semantica della campagna spam, per riconoscere i cloni futuri.
        if (verdict?.isSpam && verdict.embedding && primary === 'delivered') {
          await supabaseAdmin.from('spam_signatures').insert({
            sample: `${subject}\n${bodyText}`.slice(0, 1000),
            embedding: verdict.embedding as unknown as string,
          } as never)
        }

        if (copiesPending) return retryLater()
        return Response.json(primary === 'duplicate' ? { ok: true, duplicate: true } : { ok: true })
      },
    },
  },
})


const BLOCKED_EXT = /\.(exe|scr|com|bat|cmd|pif|msi|msp|cpl|vbs|vbe|js|jse|wsf|wsh|hta|ps1|psm1|jar|lnk|reg|dll|sys|apk|app|dmg|pkg|iso|img|vhd|vhdx|chm|scf|application|gadget|msc|appx|msix)$/i
const BLOCKED_MIME = /(x-msdownload|x-msdos-program|x-ms-installer|x-executable|x-sh|x-bat|vnd\.microsoft\.portable-executable|java-archive|x-ms-shortcut|vnd\.android\.package-archive|hta)/i
function isBlockedAttachment(filename?: string | null, mime?: string | null) {
  return BLOCKED_EXT.test((filename ?? '').trim()) || BLOCKED_MIME.test(mime ?? '')
}
