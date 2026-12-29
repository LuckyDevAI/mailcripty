/** Regole comuni sui tipi di file, valide per la posta in entrata e in uscita. */
const BLOCKED_EXT = /\.(exe|scr|com|bat|cmd|pif|msi|msp|cpl|vbs|vbe|js|jse|wsf|wsh|hta|ps1|psm1|jar|lnk|reg|dll|sys|apk|app|dmg|pkg|iso|img|vhd|vhdx|chm|scf|application|gadget|msc|appx|msix)$/i
const BLOCKED_MIME = /(x-msdownload|x-msdos-program|x-ms-installer|x-executable|x-sh|x-bat|vnd\.microsoft\.portable-executable|java-archive|x-ms-shortcut|vnd\.android\.package-archive|hta)/i
const ACTIVE_MIME = /(html|xml|svg|javascript|ecmascript)/i
const OFFICE_MIME = /^application\/vnd\.(openxmlformats|oasis\.opendocument)[a-z0-9.+-]*$/i
const MIME = /^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/i

export const BLOCKED_ATTACHMENT_MESSAGE = 'Tipo di file bloccato per sicurezza (programmi e script).'

export function isBlockedAttachment(filename?: string | null, mime?: string | null): boolean {
  // Windows ignora punti e spazi finali; i caratteri invisibili possono mascherare l'estensione.
  const name = (filename ?? '').replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/[.\s]+$/, '')
  return BLOCKED_EXT.test(name) || BLOCKED_MIME.test(mime ?? '')
}

/** Un tipo non valido o eseguibile dal browser diventa un semplice file da scaricare. */
export function safeAttachmentMime(mime?: string | null): string {
  const value = (mime ?? '').split(';')[0]?.trim().toLowerCase() ?? ''
  if (!MIME.test(value)) return 'application/octet-stream'
  if (ACTIVE_MIME.test(value) && !OFFICE_MIME.test(value)) return 'application/octet-stream'
  return value
}

/** Riconosce un programma dal contenuto, anche se è stato rinominato. Va usata prima della cifratura. */
export function looksExecutable(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 4) return false
  const view = new DataView(buffer)
  const magic = view.getUint32(0)
  // ELF, Mach-O (32/64 bit, entrambi gli ordini), Mach-O universale / classe Java
  if ([0x7f454c46, 0xfeedface, 0xfeedfacf, 0xcefaedfe, 0xcffaedfe, 0xcafebabe].includes(magic)) return true
  if (view.getUint16(0) !== 0x4d5a || buffer.byteLength < 64) return false
  const pe = view.getUint32(60, true)
  return pe + 4 <= buffer.byteLength && view.getUint32(pe) === 0x50450000
}
