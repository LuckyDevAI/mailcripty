import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { envelopeKeyId } from '@/lib/message-envelope'
import { requireActiveAccount } from '@/lib/active-account-middleware'
import { EXTERNAL_SEND_PAUSED_MESSAGE } from '@/lib/external-abuse-rules'
import { DEFAULT_SECURE_LINK_EXPIRY_DAYS, isSecureLinkExpiryDays } from '@/lib/plan-limits'

const blob = z.object({
  iv: z.string().min(1).max(64),
  ciphertext: z.string().min(1).max(200_000),
})

const createSchema = z.object({
  to: z.string().trim().toLowerCase().email().max(255),
  from: z.string().trim().toLowerCase().email().max(320).optional(),
  tokenHash: z.string().length(64),
  otpHash: z.string().length(64),
  salt: z.string().min(8).max(64),
  link: z
    .string()
    .url()
    .max(500)
    .refine((v) => {
      try {
        const u = new URL(v)
        const okHost =
          ['mailcripty.com', 'www.mailcripty.com', 'mailcripty.eu', 'www.mailcripty.eu', 'mailcripty.app', 'www.mailcripty.app'].includes(u.hostname) ||
          /\.lovable\.app$/.test(u.hostname)
        return u.protocol === 'https:' && okHost && /^\/sicuro\/[A-Za-z0-9_-]+$/.test(u.pathname)
      } catch {
        return false
      }
    }, 'Link non valido'),
  body: blob,
  subject: blob,
  expiryDays: z.number().int().refine(isSecureLinkExpiryDays).optional(),
  deferNotice: z.boolean().optional(),
})

/** Il mittente crea la cassetta sicura: il server riceve solo blob cifrati. */
export const createSecureThread = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((data: unknown) => createSchema.parse(data))
  .handler(async ({ data, context }) => {
    const supabase = (context as any).supabase
    const userId = (context as any).userId as string

    const { data: mod } = await supabase
      .from('account_moderation')
      .select('suspended, mail_frozen, external_send_paused')
      .eq('user_id', userId)
      .maybeSingle()
    if (mod?.suspended || mod?.mail_frozen) {
      throw new Error('Account sospeso o posta congelata: invio non consentito.')
    }
    if (mod?.external_send_paused) throw new Error(EXTERNAL_SEND_PAUSED_MESSAGE)

    // Come per ogni altro invio: serve la prova o un piano attivo.
    const { data: mailAccess, error: accessError } = await supabase.rpc('my_mail_access')
    if (accessError || mailAccess !== true) {
      throw new Error('Prova gratuita non attiva: avvia la prova di 30 giorni o scegli Top o Pro per continuare.')
    }

    const { resolveOwnedSender } = await import('@/lib/sender-addresses.server')
    const senderAddress = await resolveOwnedSender(supabase, userId, data.from)
    const { secureNoticeLink } = await import('@/lib/secure-notice-link.server')
    const noticeLink = await secureNoticeLink(data.link, data.tokenHash)

    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')

    const expiryDays = data.expiryDays ?? DEFAULT_SECURE_LINK_EXPIRY_DAYS
    const expiresAt = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000).toISOString()

    const { data: thread, error } = await supabaseAdmin
      .from('secure_threads')
      .insert({
        sender_id: userId,
        sender_address: senderAddress,
        recipient_email: data.to,
        token_hash: data.tokenHash,
        otp_hash: data.otpHash,
        salt: data.salt,
        expires_at: expiresAt,
        expiry_days: expiryDays,
      })
      .select('id, recipient_email, sender_address')
      .single()

    if (error) throw new Error(error.message)

    // L'oggetto cifrato è salvato come "iv.ciphertext".
    const { error: msgError } = await supabaseAdmin.from('secure_messages').insert({
      thread_id: thread.id,
      direction: 'outbound',
      iv: data.body.iv,
      ciphertext: data.body.ciphertext,
      subject_ciphertext: `${data.subject.iv}.${data.subject.ciphertext}`,
    })
    if (msgError) throw new Error(msgError.message)

    if (data.deferNotice) return { id: thread.id as string, sent: false, expiresAt }

    const { sendUserMail } = await import('@/lib/user-mail.server')
    const result = await sendUserMail(supabaseAdmin, {
      userId,
      kind: 'secure_notice',
      template: 'secure-notice',
      to: thread.recipient_email,
      senderAddress: thread.sender_address,
      templateData: {
        senderAddress: thread.sender_address,
        link: noticeLink,
        expiresLabel: new Date(expiresAt).toLocaleDateString('it-IT'),
      },
      idempotencyKey: `secure-notice-${thread.id}`,
    })

    return { id: thread.id as string, sent: result.sent, expiresAt }
  })

/** Dopo il caricamento diretto degli allegati, il mittente autorizza l'unico avviso email. */
export const finalizeSecureThread = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((data: unknown) => z.object({
    threadId: z.string().uuid(),
    tokenHash: z.string().length(64),
    link: createSchema.shape.link,
  }).parse(data))
  .handler(async ({ data, context }) => {
    const userId = (context as any).userId as string
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { data: thread, error } = await supabaseAdmin
      .from('secure_threads')
      .select('id,sender_id,sender_address,recipient_email,token_hash,expires_at')
      .eq('id', data.threadId)
      .single()
    if (error || !thread || thread.sender_id !== userId || thread.token_hash !== data.tokenHash) throw new Error('Link protetto non autorizzato')
    if (new Date(thread.expires_at as string) <= new Date()) throw new Error('Link protetto scaduto')
    const { secureNoticeLink } = await import('@/lib/secure-notice-link.server')
    const noticeLink = await secureNoticeLink(data.link, data.tokenHash)
    const { sendUserMail } = await import('@/lib/user-mail.server')
    const result = await sendUserMail(supabaseAdmin, {
      userId,
      kind: 'secure_notice',
      template: 'secure-notice',
      to: thread.recipient_email as string,
      senderAddress: thread.sender_address as string,
      templateData: {
        senderAddress: thread.sender_address,
        link: noticeLink,
        expiresLabel: new Date(thread.expires_at as string).toLocaleDateString('it-IT'),
      },
      idempotencyKey: `secure-notice-${thread.id}`,
    })
    return { sent: result.sent, expiresAt: thread.expires_at as string }
  })

/** Elimina una bozza di link non ancora aperta e i suoi eventuali oggetti diretti. */
export const discardSecureThread = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((data: unknown) => z.object({ threadId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const userId = (context as any).userId as string
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { data: thread, error } = await supabaseAdmin.from('secure_threads').select('id,sender_id,opened_at').eq('id', data.threadId).single()
    if (error || !thread || thread.sender_id !== userId || thread.opened_at) throw new Error('Link protetto non autorizzato')
    const { data: attachments } = await supabaseAdmin.from('secure_attachments').select('storage_path').eq('thread_id', data.threadId)
    const { attachmentObjectKey } = await import('@/lib/attachment-storage')
    const { s3Request } = await import('@/lib/hetzner-s3.server')
    await Promise.allSettled((attachments ?? []).map((row: any) => {
      const key = attachmentObjectKey(row.storage_path as string)
      return key ? s3Request('DELETE', key) : Promise.resolve()
    }))
    await supabaseAdmin.from('secure_threads').delete().eq('id', data.threadId)
    return { ok: true }
  })

// Rate-limit best-effort per worker: 8 tentativi ogni 10 minuti per token.
const attempts = new Map<string, { count: number; reset: number }>()
function tooManyAttempts(key: string): boolean {
  const now = Date.now()
  const entry = attempts.get(key)
  if (!entry || entry.reset < now) {
    attempts.set(key, { count: 1, reset: now + 10 * 60 * 1000 })
    return false
  }
  entry.count += 1
  return entry.count > 8
}

async function loadThread(tokenHash: string) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const { data } = await supabaseAdmin
    .from('secure_threads')
    .select('id, sender_id, sender_address, recipient_email, guest_user_id, otp_hash, salt, expires_at')
    .eq('token_hash', tokenHash)
    .maybeSingle()
  if (!data) return null
  if (new Date(data.expires_at as string) < new Date()) return null
  const { data: moderation } = await supabaseAdmin
    .from('account_moderation')
    .select('suspended')
    .eq('user_id', data.sender_id)
    .maybeSingle()
  if (moderation?.suspended) return null
  return data
}

/** Metadati pubblici del link: nessun contenuto, solo mittente e salt. */
export const getSecureThreadMeta = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => z.object({ tokenHash: z.string().length(64) }).parse(data))
  .handler(async ({ data }) => {
    const thread = await loadThread(data.tokenHash)
    if (!thread) return { found: false as const }
    return {
      found: true as const,
      senderAddress: thread.sender_address as string,
      recipientEmail: thread.recipient_email as string,
      salt: thread.salt as string,
      expiresAt: thread.expires_at as string,
    }
  })

/** Apertura con codice: restituisce i blob cifrati solo se l'impronta OTP combacia. */
export const openSecureThread = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) =>
    z.object({ tokenHash: z.string().length(64), otpHash: z.string().length(64) }).parse(data),
  )
  .handler(async ({ data }) => {
    if (tooManyAttempts(data.tokenHash)) {
      return { ok: false as const, reason: 'rate_limited' as const }
    }
    const thread = await loadThread(data.tokenHash)
    if (!thread) return { ok: false as const, reason: 'not_found' as const }
    if (thread.otp_hash !== data.otpHash) {
      return { ok: false as const, reason: 'bad_code' as const }
    }

    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { data: messages } = await supabaseAdmin
      .from('secure_messages')
      .select('id, direction, iv, ciphertext, subject_ciphertext, created_at')
      .eq('thread_id', thread.id)
      .order('created_at', { ascending: true })
    const { data: attachments, error: attachmentsError } = await supabaseAdmin
      .from('secure_attachments')
      .select('id,size_bytes,plain_size_bytes,iv,encrypted_metadata,nonce_prefix,chunk_count,expires_at,created_at')
      .eq('thread_id', thread.id)
      .order('created_at', { ascending: true })
    if (attachmentsError) throw new Error('Allegati non disponibili')

    await supabaseAdmin
      .from('secure_threads')
      .update({ opened_at: new Date().toISOString() })
      .eq('id', thread.id)
      .is('opened_at', null)

    return {
      ok: true as const,
      senderAddress: thread.sender_address as string,
      recipientEmail: thread.recipient_email as string,
      salt: thread.salt as string,
      expiresAt: thread.expires_at as string,
      attachments: (attachments ?? []) as Array<{
        id: string
        size_bytes: number
        plain_size_bytes: number
        iv: string
        encrypted_metadata: string
        nonce_prefix: string
        chunk_count: number
        expires_at: string
        created_at: string
      }>,
      messages: (messages ?? []) as Array<{
        id: string
        direction: string
        iv: string
        ciphertext: string
        subject_ciphertext: string | null
        created_at: string
      }>,
    }
  })

/** Chiave pubblica del mittente, per cifrare la risposta dell'ospite. */
export const getSecureThreadSenderKey = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) =>
    z.object({ tokenHash: z.string().length(64), otpHash: z.string().length(64) }).parse(data),
  )
  .handler(async ({ data }) => {
    const thread = await loadThread(data.tokenHash)
    if (!thread || thread.otp_hash !== data.otpHash) return { ok: false as const }
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('public_key_jwk')
      .eq('id', thread.sender_id as string)
      .maybeSingle()
    if (!profile?.public_key_jwk) return { ok: false as const }
    return { ok: true as const, publicKeyJwk: profile.public_key_jwk as string }
  })

const replySchema = z.object({
  tokenHash: z.string().length(64),
  otpHash: z.string().length(64),
  /** Risposta cifrata con la chiave pubblica RSA del mittente. */
  forSender: z.object({
    iv: z.string().min(1).max(64),
    ciphertext: z.string().min(1).max(200_000),
    encryptedAesKey: z.string().min(1).max(4000),
    keyId: envelopeKeyId,
    subject: z.string().trim().max(200),
  }),
  /** Copia cifrata con la chiave derivata dall'OTP, per la cassetta dell'ospite. */
  forGuest: blob,
})

/** Risposta dell'ospite: finisce cifrata nella posta in arrivo del mittente. */
export const replySecureThread = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => replySchema.parse(data))
  .handler(async ({ data }) => {
    if (tooManyAttempts(`reply:${data.tokenHash}`)) {
      return { ok: false as const, reason: 'rate_limited' as const }
    }
    const thread = await loadThread(data.tokenHash)
    if (!thread || thread.otp_hash !== data.otpHash) {
      return { ok: false as const, reason: 'not_found' as const }
    }

    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')

    const { error } = await supabaseAdmin.from('messages').insert({
      sender_id: null,
      recipient_id: thread.sender_id,
      sender_email: thread.recipient_email,
      recipient_email: thread.sender_address,
      external_address: thread.recipient_email,
      direction: 'inbound',
      is_encrypted: true,
      iv: data.forSender.iv,
      ciphertext: data.forSender.ciphertext,
      encrypted_aes_key: data.forSender.encryptedAesKey,
      key_id: data.forSender.keyId ?? null,
      status: 'sent',
    })
    if (error) throw new Error(error.message)

    await supabaseAdmin.from('secure_messages').insert({
      thread_id: thread.id,
      direction: 'inbound',
      iv: data.forGuest.iv,
      ciphertext: data.forGuest.ciphertext,
    })

    return { ok: true as const }
  })

const importSchema = z.object({
  tokenHash: z.string().length(64),
  otpHash: z.string().length(64),
  messages: z
    .array(
      z.object({
        iv: z.string().min(1).max(64),
        ciphertext: z.string().min(1).max(200_000),
        encryptedAesKey: z.string().min(1).max(4000),
        keyId: envelopeKeyId,
      }),
    )
    .max(50),
})

/**
 * L'ospite ha attivato la sua dashboard: i messaggi vengono ricifrati nel suo
 * browser con la nuova chiave pubblica e importati nella posta in arrivo.
 */
export const importSecureThreadToInbox = createServerFn({ method: 'POST' })
  .middleware([requireActiveAccount])
  .inputValidator((data: unknown) => importSchema.parse(data))
  .handler(async ({ data, context }) => {
    const userId = (context as any).userId as string
    const thread = await loadThread(data.tokenHash)
    if (!thread || thread.otp_hash !== data.otpHash) {
      return { ok: false as const, imported: 0 }
    }

    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('email, mailcripty_address')
      .eq('id', userId)
      .maybeSingle()
    const address =
      (profile?.mailcripty_address as string | null) ?? (profile?.email as string | null) ?? ''

    // Solo il destinatario del link può importare la conversazione, e una sola volta.
    const recipient = String(thread.recipient_email ?? '').toLowerCase()
    const { data: recipientOwner, error: ownerError } = await supabaseAdmin.rpc('resolve_inbound_recipient', { _address: recipient })
    if (ownerError || recipientOwner !== userId || thread.guest_user_id) {
      return { ok: false as const, imported: 0 }
    }

    // Non si importano più messaggi di quanti ne contiene la cassetta.
    const { count: stored, error: countError } = await supabaseAdmin
      .from('secure_messages')
      .select('id', { count: 'exact', head: true })
      .eq('thread_id', thread.id)
    if (countError || data.messages.length > (stored ?? 0)) {
      return { ok: false as const, imported: 0 }
    }

    // Prenotazione atomica: una seconda importazione trova la cassetta già usata.
    const { data: claimed, error: claimError } = await supabaseAdmin
      .from('secure_threads')
      .update({ guest_user_id: userId })
      .eq('id', thread.id)
      .is('guest_user_id', null)
      .select('id')
    if (claimError || (claimed ?? []).length !== 1) {
      return { ok: false as const, imported: 0 }
    }

    if (data.messages.length > 0) {
      // Il contenuto è ricifrato da chi importa e il server non può verificarne l'autore:
      // la copia appartiene solo alla casella di chi importa, mai all'account del mittente.
      const { error } = await supabaseAdmin.from('messages').insert(
        data.messages.map((m) => ({
          sender_id: null,
          recipient_id: userId,
          sender_email: address,
          external_address: thread.sender_address as string,
          recipient_email: address,
          direction: 'inbound',
          is_encrypted: true,
          iv: m.iv,
          ciphertext: m.ciphertext,
          encrypted_aes_key: m.encryptedAesKey,
          key_id: m.keyId ?? null,
          status: 'sent',
        })),
      )
      if (error) {
        await supabaseAdmin.from('secure_threads').update({ guest_user_id: null }).eq('id', thread.id)
        throw new Error(error.message)
      }
    }

    return { ok: true as const, imported: data.messages.length }
  })
