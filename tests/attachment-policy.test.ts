import { describe, expect, it } from 'vitest'
import { isBlockedAttachment, looksExecutable, safeAttachmentMime } from '../src/lib/attachment-policy'
describe('tipi di allegato', () => {
  it('blocca programmi e script anche con nomi mascherati', () => {
    for (const n of ['a.exe', 'fattura.pdf.JS', 'a.exe. ', 'a.ex\u200be']) expect(isBlockedAttachment(n, '')).toBe(true)
    expect(isBlockedAttachment('a.txt', 'application/x-msdownload')).toBe(true)
  })
  it('lascia passare i documenti comuni', () => {
    for (const n of ['a.pdf', 'a.zip', 'foto.jpg', 'evento.ics', 'a.docx']) expect(isBlockedAttachment(n, '')).toBe(false)
  })
  it('non conserva tipi che il browser eseguirebbe', () => {
    for (const m of ['text/html', 'image/svg+xml', 'application/xhtml+xml', 'non valido']) expect(safeAttachmentMime(m)).toBe('application/octet-stream')
    const docx = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    expect(safeAttachmentMime(docx)).toBe(docx)
    expect(safeAttachmentMime('image/png')).toBe('image/png')
  })
  it('riconosce un programma rinominato dal contenuto', () => {
    const pe = new Uint8Array(128); pe.set([0x4d, 0x5a]); pe[60] = 64; pe.set([0x50, 0x45, 0, 0], 64)
    expect(looksExecutable(pe.buffer)).toBe(true)
    expect(looksExecutable(new TextEncoder().encode('MZ è un testo qualsiasi').buffer as ArrayBuffer)).toBe(false)
  })
})
