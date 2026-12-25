/** Regole pure della consegna in ingresso: verificabili senza rete né database. */

export type DeliveryOutcome = 'delivered' | 'duplicate' | 'permanent' | 'transient'

/** Una consegna rimasta a metà oltre questo tempo è abbandonata: si rimuove e si ripete. */
export const INBOUND_STALE_MS = 5 * 60 * 1000
export const MAX_INBOUND_ATTACHMENTS = 20
export const MAX_INBOUND_ATTACHMENT_BYTES = 25 * 1024 * 1024

/** Toglie parentesi angolari e spazi; un Message-ID vuoto o abnorme non identifica nulla. */
export function normalizeMessageId(value: string | null | undefined): string {
  const clean = String(value ?? '').trim().replace(/^<|>$/g, '').trim()
  return clean.length > 0 && clean.length <= 998 ? clean : ''
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes as unknown as ArrayBuffer))
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * Impronta di una consegna: Message-ID, mittente visibile, destinatario e contenuto
 * (oggetto, data, testo, impronte degli allegati). Funziona anche senza Message-ID,
 * e due email diverse con lo stesso Message-ID non si scartano a vicenda.
 */
export async function inboundDedupKey(parts: {
  messageId: string | null | undefined
  from: string
  to: string
  subject: string
  date: string
  text: string
  attachmentDigests: string[]
}): Promise<string> {
  const input = JSON.stringify([
    'v2',
    normalizeMessageId(parts.messageId),
    parts.from.trim().toLowerCase(),
    parts.to.trim().toLowerCase(),
    parts.subject.trim(),
    parts.date.trim(),
    parts.text,
    parts.attachmentDigests,
  ])
  return sha256Hex(new TextEncoder().encode(input))
}

export type InboundRowState = 'none' | 'complete' | 'pending' | 'stale'

/**
 * Solo una consegna completata è un doppione. Una riga incompleta e recente è una
 * consegna ancora in corso (si riprova più tardi); una ferma da troppo va rimossa.
 */
export function inboundRowState(
  row: { created_at: string; inbound_completed_at: string | null } | null | undefined,
  now: number,
): InboundRowState {
  if (!row) return 'none'
  if (row.inbound_completed_at) return 'complete'
  const created = Date.parse(row.created_at)
  if (!Number.isFinite(created)) return 'stale'
  return now - created > INBOUND_STALE_MS ? 'stale' : 'pending'
}

/** Oltre i limiti l'email va rifiutata per intero (413): mai tagliata in silenzio. */
export function exceedsAttachmentLimits(count: number, totalBytes: number): boolean {
  return count > MAX_INBOUND_ATTACHMENTS || totalBytes > MAX_INBOUND_ATTACHMENT_BYTES
}

export type UndeliveredAttachment = { filename: string; reason: 'blocked' | 'unreadable' }

const REASON_TEXT: Record<UndeliveredAttachment['reason'], string> = {
  blocked: 'tipo di file bloccato per sicurezza / file type blocked for security',
  unreadable: 'file illeggibile nel messaggio originale / unreadable in the original message',
}
const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

/** Avviso mostrato al destinatario quando un allegato non può essere consegnato. */
export function undeliveredNotice(items: UndeliveredAttachment[]): { text: string; html: string } | null {
  if (items.length === 0) return null
  const title = 'MailCripty: allegati non consegnati / attachments not delivered'
  const lines = items.map((item) => `${item.filename || 'allegato'} — ${REASON_TEXT[item.reason]}`)
  return {
    text: `[${title}]\n${lines.map((line) => `- ${line}`).join('\n')}`,
    html: `<div style="border:1px solid #b45309;background:#fff7ed;color:#7c2d12;padding:8px 12px;margin:0 0 12px;font-family:sans-serif;font-size:14px"><strong>${escapeHtml(title)}</strong><ul>${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul></div>`,
  }
}

/** Inserisce l'avviso in testa al corpo HTML originale. */
export function withHtmlNotice(html: string, noticeHtml: string): string {
  if (!html) return html
  const body = html.match(/<body\b[^>]*>/i)
  if (!body || body.index === undefined) return noticeHtml + html
  const at = body.index + body[0].length
  return html.slice(0, at) + noticeHtml + html.slice(at)
}

/**
 * P0001: una regola della casella ha rifiutato l'email (spazio esaurito, account
 * sospeso, prova non attiva) e riprovare subito non cambia l'esito.
 * 23505 (consegna simultanea della stessa email) si decide rileggendo lo stato
 * della riga: qui vale come guasto temporaneo, come ogni altro errore.
 */
export function classifyInsertError(code: string | null | undefined): 'permanent' | 'transient' {
  return code === 'P0001' ? 'permanent' : 'transient'
}
