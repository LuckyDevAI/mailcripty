import { describe, expect, it } from 'vitest'
import { assertMfaSession, isMfaSessionVerified, type MfaSessionClient } from '../src/lib/mfa-session'

function client(data: unknown, error: unknown = null): MfaSessionClient {
  return { rpc: async () => ({ data, error }) }
}

describe('verifica obbligatoria del secondo fattore', () => {
  it('rifiuta una sessione con secondo fattore ancora da completare', async () => {
    await expect(assertMfaSession(client(false))).rejects.toThrow('MFA_REQUIRED')
  })
  it('accetta esclusivamente una conferma positiva del controllo del database', async () => {
    await expect(assertMfaSession(client(true))).resolves.toBeUndefined()
  })
  it('non concede accesso se il controllo dei fattori fallisce', async () => {
    await expect(assertMfaSession(client(null, { message: 'unavailable' }))).rejects.toThrow()
  })
  it('non considera risultati mancanti o stringhe come autorizzazioni', async () => {
    for (const value of [null, undefined, 'true', 1, {}]) {
      await expect(isMfaSessionVerified(client(value))).rejects.toThrow()
    }
  })
})