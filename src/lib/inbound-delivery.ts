/** Regole pure della consegna in ingresso: verificabili senza rete né database. */

export type DeliveryOutcome = 'delivered' | 'duplicate' | 'permanent' | 'transient'

/** Toglie parentesi angolari e spazi; un Message-ID vuoto o abnorme non identifica nulla. */
export function normalizeMessageId(value: string | null | undefined): string {
  const clean = String(value ?? '').trim().replace(/^<|>$/g, '').trim()
  return clean.length > 0 && clean.length <= 998 ? clean : ''
}

/**
 * Impronta di una consegna: stesso Message-ID, stesso mittente visibile e stesso
 * indirizzo di destinazione. Senza Message-ID non si deduplica (meglio un doppione
 * che un'email scartata per errore).
 */
export async function inboundDedupKey(
  messageId: string | null | undefined,
  from: string,
  to: string,
): Promise<string | null> {
  const id = normalizeMessageId(messageId)
  if (!id) return null
  const input = new TextEncoder().encode(`${id}\n${from.trim().toLowerCase()}\n${to.trim().toLowerCase()}`)
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', input))
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * 23505: la stessa consegna è già stata salvata (ritentativo concorrente).
 * P0001: una regola della casella l'ha rifiutata (spazio esaurito, account sospeso,
 * prova non attiva) e riprovare subito non cambia l'esito.
 * Tutto il resto è un guasto temporaneo: chi consegna deve riprovare.
 */
export function classifyInsertError(code: string | null | undefined): Exclude<DeliveryOutcome, 'delivered'> {
  if (code === '23505') return 'duplicate'
  if (code === 'P0001') return 'permanent'
  return 'transient'
}
