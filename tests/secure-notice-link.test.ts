import { describe, expect, it } from 'vitest'
import { secureNoticeLink } from '../src/lib/secure-notice-link.server'

async function fingerprint(token: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`token::${token}`))
  return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('')
}

describe('link della cassetta sicura', () => {
  it('usa il dominio ufficiale e conserva il token corretto', async () => {
    const hash = await fingerprint('token_123')
    expect(await secureNoticeLink('https://id-preview.example/sicuro/token_123', hash))
      .toBe('https://mailcripty.com/sicuro/token_123')
  })
  it('rifiuta un link che non apre la cassetta creata', async () => {
    await expect(secureNoticeLink('https://mailcripty.com/sicuro/another', await fingerprint('token_123')))
      .rejects.toThrow('non corrispondente')
  })
  it('rifiuta destinazioni o parametri estranei alla cassetta', async () => {
    for (const path of ['/piani', '/sicuro/token_123?redirect=evil', '/sicuro/token_123#evil']) {
      await expect(secureNoticeLink(`https://mailcripty.com${path}`, await fingerprint('token_123')))
        .rejects.toThrow('Link non valido')
    }
  })
})