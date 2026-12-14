import { describe, expect, it } from 'vitest'
import { complaintCountSince, shouldPauseExternalSending } from '@/lib/external-abuse-rules'
import { userMailIdentity } from '@/lib/user-mail-identity'

const now = Date.parse('2026-12-14T10:00:00.000Z')

describe('sospensione dell’invio esterno per reclami spam', () => {
  it('sospende alla terza segnalazione, non prima', () => {
    expect(shouldPauseExternalSending(2)).toBe(false)
    expect(shouldPauseExternalSending(3)).toBe(true)
  })
  it('conta le segnalazioni degli ultimi 30 giorni', () => {
    expect(complaintCountSince(now, null)).toBe('2026-11-14T10:00:00.000Z')
  })
  it('dopo la riattivazione dell’admin riparte da quella data', () => {
    expect(complaintCountSince(now, '2026-12-10T08:00:00.000Z')).toBe('2026-12-10T08:00:00.000Z')
    expect(complaintCountSince(now, '2026-01-01T00:00:00.000Z')).toBe('2026-11-14T10:00:00.000Z')
  })
})

describe('identità della posta scritta dagli utenti', () => {
  it('usa l’indirizzo .com dell’utente con la dicitura via MailCripty', () => {
    expect(userMailIdentity('Mario@mailcripty.com')).toEqual({ fromName: 'mario via MailCripty', fromAddress: 'mario@mailcripty.com' })
  })
  it('per gli altri domini indica il dominio senza usarlo come mittente tecnico', () => {
    expect(userMailIdentity('mario@mailcripty.eu')).toEqual({ fromName: 'mario (mailcripty.eu) via MailCripty' })
    expect(userMailIdentity('info@fastiseasy.com')).toEqual({ fromName: 'info (fastiseasy.com) via MailCripty' })
  })
  it('non si presenta mai con il solo nome del servizio né accetta caratteri di intestazione', () => {
    for (const bad of [null, '', 'MailCripty', 'a"b@mailcripty.com', 'a\r\nBcc: x@y.z@mailcripty.com']) {
      expect(userMailIdentity(bad)).toEqual({ fromName: 'Utente via MailCripty' })
    }
  })
})
