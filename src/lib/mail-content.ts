const htmlEntities: Record<string, string> = {
  amp: '&',
  apos: "'",
  gt: '>',
  lt: '<',
  nbsp: ' ',
  quot: '"',
  zwnj: '',
  zwj: '',
  shy: '',
  lrm: '',
  rlm: '',
}

/** Spaziatori invisibili usati per il "preheader padding" delle newsletter. */
export function stripInvisibleMailChars(value: string) {
  return value
    .replace(/&(zwnj|zwj|shy|lrm|rlm);|&#(8203|8204|8205|8206|8207|173|847|65279);|&#x(200b|200c|200d|200e|200f|ad|34f|feff);/gi, '')
    .replace(/[\u200b-\u200f\u00ad\u034f\u2060\ufeff]/g, '')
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
      // Commenti condizionali Outlook (<!--[if mso]><xml>...96...</xml><![endif]-->)
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<xml\b[\s\S]*?<\/xml>/gi, ' ')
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

/** Rimuove il "96" residuo (PixelsPerInch di Outlook) dalle email già salvate. */
export function stripOutlookDpiResidue(value: string) {
  return value.replace(/^(?:\s*96(?![\w.,]))+\s*(?=\S)/, '')
}

export function readableMailContent(subject: string | null, body: string | null) {
  return {
    subject: decodeMailSubject(subject ?? ''),
    body: stripOutlookDpiResidue(decodeMailBody(body ?? '')),
  }
}
/** Divide headers e corpo di una sezione MIME. */
function splitMimeSection(section: string) {
  const sep = section.indexOf('\n\n')
  if (sep === -1) return { headers: section, body: '' }
  return { headers: section.slice(0, sep), body: section.slice(sep + 2) }
}

function mimeBoundary(headers: string) {
  const match = headers.match(/boundary\s*=\s*"([^"]+)"|boundary\s*=\s*([^;\s]+)/i)
  return match ? (match[1] ?? match[2] ?? '').trim() : null
}

function decodeSectionBody(headers: string, body: string) {
  const enc = (headers.match(/content-transfer-encoding:\s*([^\s;]+)/i)?.[1] ?? '').toLowerCase()
  try {
    if (enc === 'base64') return decodeBase64Utf8(body)
    if (enc === 'quoted-printable') return decodeQuotedPrintable(body)
  } catch {
    // Testo malformato: si conserva il contenuto originale.
  }
  return body
}

type MimeTextResult = {
  text: string
  htmlWithLink: boolean
}

function readMimeSection(headers: string, body: string, depth = 0): MimeTextResult {
  if (depth > 6) return { text: '', htmlWithLink: false }
  const contentType = (headers.match(/content-type:\s*([^;\n]+)/i)?.[1] ?? 'text/plain')
    .trim()
    .toLowerCase()
  const disposition = (headers.match(/content-disposition:\s*([^;\n]+)/i)?.[1] ?? '')
    .trim()
    .toLowerCase()

  if (contentType.startsWith('multipart/')) {
    const boundary = mimeBoundary(headers)
    if (!boundary) return { text: '', htmlWithLink: false }
    const results: MimeTextResult[] = []
    for (const chunk of body.split(`--${boundary}`).slice(1)) {
      if (chunk.startsWith('--')) break
      const part = splitMimeSection(chunk.replace(/^\n/, ''))
      const result = readMimeSection(part.headers, part.body, depth + 1)
      if (result.text) results.push(result)
    }
    if (results.length === 0) return { text: '', htmlWithLink: false }
    if (contentType.startsWith('multipart/alternative')) {
      return results.find((part) => part.htmlWithLink) ?? results[0] ?? { text: '', htmlWithLink: false }
    }
    return {
      text: results.map((part) => part.text).join('\n\n'),
      htmlWithLink: results.some((part) => part.htmlWithLink),
    }
  }

  if (disposition === 'attachment') return { text: '', htmlWithLink: false }
  if (!contentType.startsWith('text/')) return { text: '', htmlWithLink: false }

  const decoded = decodeSectionBody(headers, body)
  const isHtml = contentType.startsWith('text/html')
  const text = (isHtml ? stripMailHtml(decoded) : decoded).trim()
  return { text, htmlWithLink: isHtml && /https?:\/\//i.test(text) }
}

/** Vero quando il testo salvato è in realtà un messaggio MIME grezzo. */
export function looksLikeRawMime(value: string) {
  return (
    /^content-type:\s*\S+/im.test(value) &&
    (/boundary\s*=/i.test(value) || /^content-transfer-encoding:/im.test(value))
  )
}

/**
 * Estrae il corpo leggibile da un messaggio MIME grezzo, gestendo
 * multipart annidati e scartando gli allegati.
 */
export function extractMimeText(raw: string) {
  const normalized = raw.replace(/\r\n/g, '\n')
  const { headers, body } = splitMimeSection(normalized)
  const result = readMimeSection(headers, body)
  return (result.text || decodeSectionBody(headers, body)).trim()
}
