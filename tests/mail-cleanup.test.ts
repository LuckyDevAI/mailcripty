import { describe, expect, it } from 'vitest'
import { stripMailHtml, stripOutlookDpiResidue } from '../src/lib/mail-content'
import { splitLinks, unwrapRedirectLink } from '../src/lib/mail-links'

describe('pulizia email', () => {
  it('toglie il 96 dei commenti Outlook', () => {
    const html = '<!--[if gte mso 9]><xml><o:PixelsPerInch>96</o:PixelsPerInch></xml><![endif]--><p>Ciao</p>'
    expect(stripMailHtml(html)).toBe('Ciao')
    expect(stripOutlookDpiResidue('96 Ciao https://x.it')).toBe('Ciao https://x.it')
  })
  it('estrae la destinazione dai redirect Google', () => {
    const g = 'https://www.google.com/url?q=https%3A%2F%2Fwww.areazelig.it%2Fprogrammazione&sa=D'
    expect(unwrapRedirectLink(g)).toBe('https://www.areazelig.it/programmazione')
    expect(splitLinks(`vai ${g}`)[1]?.href).toBe('https://www.areazelig.it/programmazione')
  })
})
