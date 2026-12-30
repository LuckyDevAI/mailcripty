import { beforeEach, expect, it, vi } from 'vitest'

type Row = { session_id: string; user_id: string; challenge_hash: string | null; challenge_expires_at: string | null; unlocked_until?: string }
const db = vi.hoisted(() => ({ publicKey: '', row: null as null | Record<string, any>, enforced: 0 }))

vi.mock('../src/integrations/supabase/client.server', () => ({
  supabaseAdmin: {
    from: (table: string) => {
      const filters: ((r: any) => boolean)[] = []
      let patch: any = null
      const c: any = {
        select: () => {
          if (!patch) return c
          const hit = db.row && filters.every((f) => f(db.row))
          if (hit) Object.assign(db.row!, patch)
          return Promise.resolve({ data: hit ? [db.row] : [], error: null })
        },
        eq: (k: string, v: unknown) => (filters.push((r) => r[k] === v), c),
        neq: () => c,
        lt: async () => ({ error: null }),
        gt: (k: string, v: string) => (filters.push((r) => r[k] > v), c),
        maybeSingle: async () => ({ data: { public_key_jwk: db.publicKey }, error: null }),
        update: (p: any) => ((patch = p), c),
        delete: () => c,
        upsert: async (r: Row) => {
          if (table === 'vault_enforcement') db.enforced++
          else db.row = { ...r }
          return { error: null }
        },
      }
      return c
    },
  },
}))

import { acceptVaultAnswer, issueVaultChallenge } from '../src/lib/vault-proof.server'

const user = '083da989-e27f-482d-872e-41ef85e0fdf3'
const session = '11111111-1111-4111-8111-111111111111'
let keys: CryptoKeyPair
const open = async (challenge: string, key: CryptoKey) =>
  new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, key, Uint8Array.from(atob(challenge), (c) => c.charCodeAt(0))))

beforeEach(async () => {
  keys = await crypto.subtle.generateKey(
    { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt', 'decrypt'],
  )
  db.publicKey = JSON.stringify(await crypto.subtle.exportKey('jwk', keys.publicKey))
  db.row = null
  db.enforced = 0
})

it('sblocca solo chi apre la prova con la chiave privata, una volta sola', async () => {
  const challenge = (await issueVaultChallenge(user, session))!
  expect(await acceptVaultAnswer(user, session, 'risposta inventata', null)).toBe(false)
  const answer = await open(challenge, keys.privateKey)
  expect(await acceptVaultAnswer(user, session, answer, null)).toBe(true)
  expect(await acceptVaultAnswer(user, session, answer, null)).toBe(false)
})

it('una prova scaduta o di un’altra sessione non sblocca', async () => {
  const answer = await open((await issueVaultChallenge(user, session))!, keys.privateKey)
  expect(await acceptVaultAnswer(user, '22222222-2222-4222-8222-222222222222', answer, null)).toBe(false)
  db.row!['challenge_expires_at'] = '2020-01-01T00:00:00.000Z'
  expect(await acceptVaultAnswer(user, session, answer, null)).toBe(false)
})

it('la protezione per tutti parte solo dal sito pubblicato', async () => {
  const run = async (host: string) =>
    acceptVaultAnswer(user, session, await open((await issueVaultChallenge(user, session))!, keys.privateKey), host)
  await run('localhost:8080')
  expect(db.enforced).toBe(0)
  await run('mailcripty.com')
  expect(db.enforced).toBe(1)
})
