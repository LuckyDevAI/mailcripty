const htmlEntities: Record<string, string> = {
  amp: '&',
  apos: "'",
  gt: '>',
  lt: '<',
  nbsp: ' ',
  quot: '"',
}

function decodeHtmlEntities(value: string) {
  return value.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => {
    const lower = entity.toLowerCase()
    if (lower.startsWith('#x')) return String.fromCodePoint(Number.parseInt(lower.slice(2), 16))
    if (lower.startsWith('#')) return String.fromCodePoint(Number.parseInt(lower.slice(1), 10))
    return htmlEntities[lower] ?? match
  })
}

export function stripMailHtml(value: string) {
  return decodeHtmlEntities(
    value
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      // Conserva i link: "testo <url>"
      .replace(
        /<a\b[^>]*href\s*=\s*["']?(https?:\/\/[^"'\s>]+)["']?[^>]*>([\s\S]*?)<\/a>/gi,
        (_match, href: string, inner: string) => {
          const label = decodeHtmlEntities(inner.replace(/<[^>]+>/g, ' '))
            .replace(/\s+/g, ' ')
            .trim()
          if (!label || label === href) return ` ${href} `
          return ` ${label}: ${href} `
        },
      )
      .replace(/<\s*br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|tr|h[1-6])>/gi, '\n\n')
      .replace(/<li[^>]*>/gi, '• ')
      .replace(/<\/li>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t]+\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}


function decodeBase64Utf8(value: string) {
  const clean = value.replace(/\s+/g, '')
  const padded = clean.padEnd(Math.ceil(clean.length / 4) * 4, '=')
  const binary = atob(padded)
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}

function decodeQuotedPrintable(value: string) {
  const joined = value.replace(/=\r?\n/g, '')
  const bytes: number[] = []
  for (let index = 0; index < joined.length; index += 1) {
    if (joined[index] === '=' && /^[0-9a-f]{2}$/i.test(joined.slice(index + 1, index + 3))) {
      bytes.push(Number.parseInt(joined.slice(index + 1, index + 3), 16))
      index += 2
    } else {
      bytes.push(joined.charCodeAt(index) & 0xff)
    }
  }
  return new TextDecoder('utf-8').decode(Uint8Array.from(bytes))
}

function isBase64(value: string) {
  // Il base64 vero non contiene spazi: solo righe lunghe separate da a capo.
  // Un testo normale ("Ciao come stai...") deve restare intatto.
  const lines = value.trim().split(/\r?\n/).filter((line) => line.trim() !== '')
  if (lines.length === 0) return false
  if (lines.some((line) => /[ \t]/.test(line))) return false
  const compact = lines.join('')
  if (compact.length < 32 || compact.length % 4 !== 0) return false
  if (!/^[a-z0-9+/]+={0,2}$/i.test(compact)) return false
  // Un base64 reale mescola maiuscole, minuscole e in genere cifre o simboli.
  return /[a-z]/.test(compact) && /[A-Z]/.test(compact) && /[0-9+/]/.test(compact)
}

function isPlausibleDecodedMail(value: string) {
  if (!value || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) return false
  const characters = [...value]
  const readable = characters.filter((character) =>
    character === '\n' || character === '\r' || character === '\t' || /[\p{L}\p{N}\p{P}\p{Zs}]/u.test(character),
  ).length
  if (readable / characters.length < 0.98) return false

  // Un corpo email decodificato contiene normalmente parole separate,
  // punteggiatura oppure markup. Evita di reinterpretare testo semplice.
  return /\s|[.,;:!?@<>/]/u.test(value)
}

export function decodeMailSubject(value: string) {
  return value
    .replace(/\?=\s+=\?/g, '?==?')
    .replace(/=\?([^?]+)\?([bq])\?([^?]*)\?=/gi, (match, _charset, encoding, data) => {
      try {
        return encoding.toLowerCase() === 'b'
          ? decodeBase64Utf8(data)
          : decodeQuotedPrintable(String(data).replace(/_/g, ' '))
      } catch {
        return match
      }
    })
    .trim()
}

export function decodeMailBody(value: string) {
  let text = value.trim()

  for (let pass = 0; pass < 3 && isBase64(text); pass += 1) {
    try {
      const decoded = decodeBase64Utf8(text)
      if (!isPlausibleDecodedMail(decoded)) break
      text = decoded.trim()
    } catch {
      break
    }
  }

  if (/=[0-9a-f]{2}/i.test(text) && /=\r?\n/.test(text)) {
    try {
      text = decodeQuotedPrintable(text)
    } catch {
      // Mantiene il contenuto originale se il messaggio è malformato.
    }
  }

  return /<\/?[a-z][\s\S]*>/i.test(text) ? stripMailHtml(text) : text.trim()
}

/**
 * Normalizzazione sicura per un messaggio già decodificato dal gateway MIME.
 * Non tenta mai di indovinare Base64: il testo salvato non può essere alterato.
 */
export function normalizeIncomingMailBody(value: string) {
  const text = value.trim()
  return /<\/?[a-z][\s\S]*>/i.test(text) ? stripMailHtml(text) : text
}

export function readableMailContent(subject: string | null, body: string | null) {
  return {
    subject: decodeMailSubject(subject ?? ''),
    body: decodeMailBody(body ?? ''),
  }
}