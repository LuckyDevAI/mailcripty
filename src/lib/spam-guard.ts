/**
 * Filtro antispam lato client (euristico) per i messaggi in uscita.
 * Tre tecniche: honeypot, blacklist dinamica (regole dal database), rate limiting.
 * Non sostituisce il motore server: filtra prima dell'invio e risparmia risorse.
 */

export type ClientSpamRule = { pattern: string; weight: number; is_regex?: boolean }

export type GuardResult = {
  score: number
  blocked: boolean
  suspicious: boolean
  reasons: string[]
}

/** Regole di partenza sempre attive, indipendenti dal database. */
export const BASE_RULES: ClientSpamRule[] = [
  { pattern: 'viagra', weight: 40 },
  { pattern: 'casino', weight: 30 },
  { pattern: 'bitcoin gratis', weight: 40 },
  { pattern: 'hai vinto', weight: 35 },
  { pattern: 'clicca qui subito', weight: 30 },
  { pattern: 'guadagna da casa', weight: 35 },
  { pattern: 'prestito immediato', weight: 30 },
  { pattern: 'carta di credito scaduta', weight: 40 },
  { pattern: 'conferma le tue credenziali', weight: 45 },
  { pattern: 'eredita milionaria', weight: 45 },
]

const SUSPICIOUS_TLDS = ['.ru', '.cn', '.tk', '.xyz', '.top', '.click']
const SHORTENERS = ['bit.ly', 'tinyurl.com', 'cutt.ly', 'is.gd', 't.co', 'rb.gy']

/** Sequenze casuali tipo "asdkjhqwe" o caratteri ripetuti tipo "!!!!!". */
function hasGibberish(text: string) {
  return /([a-z])\1{4,}/i.test(text) || /[!?$€]{4,}/.test(text)
}

function isRandomLocalPart(address: string) {
  const local = address.split('@')[0] ?? ''
  return local.length > 12 && /^[a-z0-9]+$/i.test(local) && !/[aeiou]{1}/i.test(local.slice(0, 8))
}

/** Confronta il testo con una regola: espressione regolare oppure testo semplice. */
function matchesRule(haystack: string, rule: ClientSpamRule) {
  if (rule.is_regex) {
    try {
      return new RegExp(rule.pattern, 'i').test(haystack)
    } catch {
      return false
    }
  }
  return haystack.includes(rule.pattern.toLowerCase())
}

export function evaluateOutgoing(input: {
  to: string
  subject: string
  body: string
  honeypot: string
  rules?: ClientSpamRule[]
}): GuardResult {
  const reasons: string[] = []
  let score = 0

  // 1) Honeypot: solo un bot compila un campo invisibile.
  if (input.honeypot.trim()) {
    return {
      score: 100,
      blocked: true,
      suspicious: true,
      reasons: ['Compilazione automatica rilevata'],
    }
  }

  const address = input.to.toLowerCase().trim()
  const haystack = `${input.subject}\n${input.body}`.toLowerCase()

  // 2) Blacklist dinamica: regole di base + regole apprese dal filtro server.
  for (const rule of [...BASE_RULES, ...(input.rules ?? [])]) {
    if (matchesRule(haystack, rule)) {
      score += rule.weight
      reasons.push(`Contenuto sospetto: "${rule.pattern}"`)
      if (reasons.length >= 4) break
    }
  }

  if (SUSPICIOUS_TLDS.some((t) => address.endsWith(t))) {
    score += 25
    reasons.push('Dominio destinatario a rischio')
  }
  if (SHORTENERS.some((s) => haystack.includes(s))) {
    score += 20
    reasons.push('Link accorciato nel testo')
  }
  if (hasGibberish(haystack)) {
    score += 15
    reasons.push('Caratteri ripetuti o testo casuale')
  }
  if (isRandomLocalPart(address)) {
    score += 15
    reasons.push('Indirizzo destinatario generato a caso')
  }
  const links = haystack.match(/https?:\/\//g)?.length ?? 0
  if (links > 2) {
    score += 15
    reasons.push('Troppi link nel messaggio')
  }

  score = Math.min(100, score)
  return { score, blocked: score >= 70, suspicious: score >= 40, reasons }
}

/** 3) Rate limiting UI: blocca clic ripetuti e invii a raffica. */
export function createRateLimiter(maxSends: number, windowMs: number) {
  let stamps: number[] = []
  return {
    check(): { allowed: boolean; retryInSeconds: number } {
      const now = Date.now()
      stamps = stamps.filter((t) => now - t < windowMs)
      if (stamps.length >= maxSends) {
        const oldest = stamps[0] ?? now
        return { allowed: false, retryInSeconds: Math.ceil((windowMs - (now - oldest)) / 1000) }
      }
      return { allowed: true, retryInSeconds: 0 }
    },
    record() {
      stamps.push(Date.now())
    },
  }
}
