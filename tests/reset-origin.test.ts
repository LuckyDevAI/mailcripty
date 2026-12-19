import { describe, expect, it } from 'vitest'
import { resetOrigin } from '../src/lib/reset-origin'

describe('destinazione del link di recupero password', () => {
  it('accetta i domini ufficiali', () => {
    expect(resetOrigin('https://mailcripty.eu')).toBe('https://mailcripty.eu')
    expect(resetOrigin('https://mailcripty.lovable.app')).toBe('https://mailcripty.lovable.app')
  })
  it('rifiuta sottodomini lovable.app scelti da chi chiama', () => {
    expect(resetOrigin('https://mailcripty-login.lovable.app')).toBe('https://mailcripty.com')
    expect(resetOrigin('https://evil.example')).toBe('https://mailcripty.com')
  })
})
