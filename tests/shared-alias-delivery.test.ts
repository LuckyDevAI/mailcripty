import { webcrypto } from 'node:crypto'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  owner: '11111111-1111-4111-8111-111111111111',
  manager: '22222222-2222-4222-8222-222222222222',
  sender: '33333333-3333-4333-8333-333333333333',
  assignments: [] as unknown[],
  profiles: [] as { id: string; public_key_jwk: string | null }[],
  rows: [] as Record<string, unknown>[],
  lookup: vi.fn(),
  insert: vi.fn(),
  resolveSender: vi.fn(),
  assignmentError: null as { message: string } | null,
  userId: '33333333-3333-4333-8333-333333333333',
  keys: [] as Record<string, unknown>[],
  wraps: [] as Record<string, unknown>[],
  middleware: { name: 'active-account' },
}))

vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => {
    let parse = (value: unknown) => value
    let middleware: unknown[] = []
    const builder = {
      middleware(value: unknown[]) { middleware = value; return builder },
      inputValidator(value: typeof parse) { parse = value; return builder },
      handler(handler: (input: unknown) => unknown) {
        return Object.assign(({ data }: { data?: unknown } = {}) => handler({
          data: parse(data), context: { userId: state.userId, supabase: {} },
        }), { middleware })
      },
    }
    return builder
  },
}))
vi.mock('../src/lib/active-account-middleware', () => ({ requireActiveAccount: state.middleware }))
vi.mock('../src/lib/sender-addresses.server', () => ({ resolveOwnedSender: state.resolveSender }))
vi.mock('../src/integrations/supabase/client.server', () => ({ supabaseAdmin: {
  rpc: state.lookup,
  from(table: string) {
    if (table === 'shared_alias_assignments') return {
      select: () => Object.assign(Promise.resolve({ data: state.assignments, error: state.assignmentError }), {
        eq: (_f: string, owner: string) => Promise.resolve({
          data: (state.assignments as { user_aliases: { user_id: string } }[]).filter((a) => a.user_aliases.user_id === owner), error: null,
        }),
      }),
    }
    if (table === 'user_aliases') {
      let owner = ''
      const q = { select: () => q, eq: (f: string, v: string) => { if (f === 'user_id') owner = v; return q },
        maybeSingle: async () => ({ data: owner === state.owner ? { address: 'support@mailcripty.com' } : null, error: null }) }
      return q
    }
    if (table === 'shared_alias_keys') {
      const q = { select: () => q, eq: () => q, order: () => q, limit: () => q,
        maybeSingle: async () => ({ data: state.keys.at(-1) ?? null, error: null }),
        insert: (row: Record<string, unknown>) => {
          const saved = { id: `key-${state.keys.length}`, ...row }
          state.keys.push(saved)
          return { select: () => ({ single: async () => ({ data: saved, error: null }) }) }
        } }
      return q
    }
    if (table === 'shared_alias_key_wraps') return {
      select: () => ({ eq: (_f: string, id: string) => Promise.resolve({ data: state.wraps.filter((w) => w['alias_key_id'] === id), error: null }) }),
      insert: async (rows: Record<string, unknown>[]) => { state.wraps.push(...rows); return { error: null } },
    }
    if (table === 'profiles') return {
      select: () => ({ in: (_field: string, ids: string[]) => Promise.resolve({
        data: state.profiles.filter((p) => ids.includes(p.id)), error: null,
      }) }),
    }
    if (table === 'messages') return { insert: state.insert }
    throw new Error(`Unexpected table ${table}`)
  },
} }))

import { getSharedAliasDeliveryKey, getSharedAliasKeyWork, saveSharedAliasKey, sendSharedAliasEncryptedMessage } from '../src/lib/shared-aliases.functions'
import { decryptBytes, decryptMessage, encryptBytes, encryptMessage, exportKey, generateKeyPair, importPrivateKey, linkSharedKey, messageEnvelope } from '../src/lib/crypto'

const address = 'support@mailcripty.eu'
const payload = JSON.stringify({ subject: 'Risposta interna', body: 'Messaggio privato al gruppo' })
let ownerKey: CryptoKeyPair
let managerKey: CryptoKeyPair
let senderKey: CryptoKeyPair
let publicKeys: string[]

beforeAll(async () => {
  vi.stubGlobal('window', { crypto: webcrypto })
  ownerKey = await generateKeyPair()
  managerKey = await generateKeyPair()
  senderKey = await generateKeyPair()
  publicKeys = await Promise.all([ownerKey, managerKey, senderKey].map((key) => exportKey(key.publicKey)))
})

beforeEach(() => {
  state.rows = []
  state.keys = []
  state.wraps = []
  state.userId = state.sender
  state.assignmentError = null
  state.assignments = [{ manager_id: state.manager, user_aliases: {
    id: '44444444-4444-4444-8444-444444444444', address: 'support@mailcripty.com', user_id: state.owner, is_active: true,
  } }]
  state.profiles = [state.owner, state.manager, state.sender].map((id, i) => ({ id, public_key_jwk: publicKeys[i] ?? null }))
  state.lookup.mockReset().mockResolvedValue({ data: [{ id: state.owner }], error: null })
  state.resolveSender.mockReset().mockResolvedValue('sender@mailcripty.com')
  state.insert.mockReset().mockImplementation(async (rows: Record<string, unknown>[]) => {
    state.rows.push(...rows)
    return { error: null }
  })
})

/** Come fa il browser del titolare: nuova chiave, copia cifrata per ogni partecipante. */
async function rotate() {
  state.userId = state.owner
  try {
    const { aliases } = await getSharedAliasKeyWork()
    for (const { aliasId, members } of aliases) {
      const pair = await generateKeyPair()
      const jwk = await exportKey(pair.privateKey)
      await saveSharedAliasKey({ data: {
        aliasId, publicKeyJwk: await exportKey(pair.publicKey),
        wraps: await Promise.all(members.map(async (m) => ({ userId: m.id, blob: await encryptMessage(jwk, m.public_key_jwk) }))),
      } })
    }
    return aliases.length
  } finally {
    state.userId = state.sender
  }
}
async function request() {
  const { publicKeyJwk } = await getSharedAliasDeliveryKey({ data: { address } })
  if (!publicKeyJwk) throw new Error('chiave non pronta')
  return {
    address,
    senderBlob: await encryptMessage(payload, publicKeys[2]!),
    aliasBlob: await encryptMessage(payload, publicKeyJwk),
    scheduledAt: null, inReplyTo: null, threadId: null, hasAttachments: false,
  }
}
const envelopeOf = (r: Record<string, unknown>) =>
  messageEnvelope(String(r['iv']), String(r['ciphertext']), String(r['encrypted_aes_key']), String(r['key_id'] ?? r['member_key_id']))
/** Chiave personale del partecipante con le chiavi degli alias già collegate. */
async function unlock(id: string, pair: CryptoKeyPair) {
  const key = await importPrivateKey(await exportKey(pair.privateKey))
  for (const w of state.wraps.filter((x) => x['user_id'] === id)) await linkSharedKey(envelopeOf(w), key)
  return key
}

describe('shared alias internal encrypted delivery', () => {
  it('gives a sender only the alias key: no member ids, personal keys or count', async () => {
    await rotate()
    const result = await getSharedAliasDeliveryKey({ data: { address } })
    expect(Object.keys(result).sort()).toEqual(['publicKeyJwk', 'shared'])
    const text = JSON.stringify(result)
    for (const secret of [state.owner, state.manager, ...publicKeys.map((k) => String(JSON.parse(k).n))]) expect(text).not.toContain(secret)
    const sent = await sendSharedAliasEncryptedMessage({ data: await request() })
    expect(Object.keys(sent).sort()).toEqual(['id', 'thread_id'])
    expect(JSON.stringify(sent)).not.toContain(state.manager)
  })

  it('lets owner and manager read message and attachment, and nobody else', async () => {
    await rotate()
    const data = await request()
    await sendSharedAliasEncryptedMessage({ data })
    const { publicKeyJwk } = await getSharedAliasDeliveryKey({ data: { address } })
    const file = await encryptBytes(new TextEncoder().encode('file').buffer as ArrayBuffer, [publicKeyJwk!])
    expect(state.rows.map((r) => r['recipient_id'])).toEqual([state.owner, state.manager])
    for (const [id, pair] of [[state.owner, ownerKey], [state.manager, managerKey]] as const) {
      const row = state.rows.find((r) => r['recipient_id'] === id)!
      const key = await unlock(id, pair)
      expect(await decryptMessage(envelopeOf(row), key)).toBe(payload)
      expect(new TextDecoder().decode(await decryptBytes(file.bytes, file.iv, file.wrappedKeys[0]!, key))).toBe('file')
      await expect(decryptMessage(envelopeOf(row), senderKey.privateKey)).rejects.toThrow()
      expect(row['plain_body']).toBeUndefined()
    }
    expect(state.insert).toHaveBeenCalledTimes(1)
  })

  it('keeps old mail readable after the alias key changes', async () => {
    await rotate()
    await sendSharedAliasEncryptedMessage({ data: await request() })
    const old = state.rows[0]!
    state.keys.push({ id: 'stale', key_id: 'x', public_key_jwk: publicKeys[2] })
    expect(await rotate()).toBe(1)
    expect(await decryptMessage(envelopeOf(old), await unlock(state.owner, ownerKey))).toBe(payload)
  })

  it('does not pass on errors about a member mailbox', async () => {
    await rotate()
    const data = await request()
    state.insert.mockResolvedValue({ error: { message: 'Account sospeso o posta congelata: ricezione non consentita' } })
    await expect(sendSharedAliasEncryptedMessage({ data })).rejects.toThrow('Invio all’alias non riuscito')
  })

  it('retains one sender copy and inbox-only manager copies', async () => {
    await rotate()
    await sendSharedAliasEncryptedMessage({ data: await request() })
    expect(state.rows.filter((r) => r['sender_id'] === state.sender)).toHaveLength(1)
    const manager = state.rows.find((r) => r['recipient_id'] === state.manager)
    expect(manager?.['sender_id']).toBeNull()
    expect(manager?.['sender_ciphertext']).toBeNull()
  })

  it('applies thread, reply reference and schedule to every copy', async () => {
    await rotate()
    const extra = { threadId: '55555555-5555-4555-8555-555555555555', inReplyTo: '66666666-6666-4666-8666-666666666666', scheduledAt: '2026-11-22T12:00:00.000Z', hasAttachments: true }
    await sendSharedAliasEncryptedMessage({ data: { ...await request(), ...extra } })
    for (const r of state.rows) expect(r).toMatchObject({ thread_id: extra.threadId, in_reply_to: extra.inReplyTo, scheduled_at: extra.scheduledAt, status: 'scheduled', has_attachments: true })
  })

  it('does not add shared recipients to an ordinary address', async () => {
    expect(await getSharedAliasDeliveryKey({ data: { address: 'ordinary@mailcripty.com' } })).toEqual({ shared: false, publicKeyJwk: null })
  })

  it('refuses delivery until the owner renews the key after a member change', async () => {
    await rotate()
    const data = await request()
    expect(await rotate()).toBe(0)
    const added = '77777777-7777-4777-8777-777777777777'
    state.profiles.push({ id: added, public_key_jwk: publicKeys[2]! })
    state.assignments = [...state.assignments, { ...(state.assignments[0] as object), manager_id: added }]
    expect(await getSharedAliasDeliveryKey({ data: { address } })).toEqual({ shared: true, publicKeyJwk: null })
    await expect(sendSharedAliasEncryptedMessage({ data })).rejects.toThrow('condivisione')
    expect(state.rows).toHaveLength(0)
    expect(await rotate()).toBe(1)
    await expect(sendSharedAliasEncryptedMessage({ data })).rejects.toThrow('condivisione')
    await sendSharedAliasEncryptedMessage({ data: await request() })
    expect(state.rows).toHaveLength(3)
  })

  it('asks for a new key when a member renews the personal one', async () => {
    await rotate()
    state.profiles = state.profiles.map((p) => ({ ...p, public_key_jwk: p.id === state.manager ? publicKeys[2]! : p.public_key_jwk }))
    expect((await getSharedAliasDeliveryKey({ data: { address } })).publicKeyJwk).toBeNull()
  })

  it('never reveals which member is missing keys', async () => {
    state.profiles = state.profiles.map((p) => ({ ...p, public_key_jwk: p.id === state.manager ? null : p.public_key_jwk }))
    expect(await rotate()).toBe(0)
    expect(await getSharedAliasDeliveryKey({ data: { address } })).toEqual({ shared: true, publicKeyJwk: null })
  })

  it('shows members and accepts keys only from the alias owner', async () => {
    expect(await getSharedAliasKeyWork()).toEqual({ aliases: [] })
    const blob = await encryptMessage('x', publicKeys[0]!)
    const data = { aliasId: '44444444-4444-4444-8444-444444444444', publicKeyJwk: publicKeys[2]!, wraps: [{ userId: state.owner, blob }, { userId: state.manager, blob }] }
    await expect(saveSharedAliasKey({ data })).rejects.toThrow('non trovato')
    state.userId = state.owner
    await expect(saveSharedAliasKey({ data })).rejects.toThrow('partecipanti')
    expect(state.keys).toHaveLength(0)
  })

  it('fails closed on sharing query errors or a directory ownership mismatch', async () => {
    state.assignmentError = { message: 'Unavailable' }
    await expect(getSharedAliasDeliveryKey({ data: { address } })).rejects.toThrow('non disponibili')
    state.assignmentError = null
    state.lookup.mockResolvedValue({ data: [{ id: state.sender }], error: null })
    await expect(getSharedAliasDeliveryKey({ data: { address } })).rejects.toThrow('non disponibile')
  })

  it('verifies sender ownership and active-account middleware', async () => {
    await rotate()
    const data = { ...await request(), from: 'forged@mailcripty.com' }
    state.resolveSender.mockRejectedValue(new Error('Mittente non autorizzato'))
    await expect(sendSharedAliasEncryptedMessage({ data })).rejects.toThrow('non autorizzato')
    expect(state.rows).toHaveLength(0)
    for (const fn of [sendSharedAliasEncryptedMessage, getSharedAliasDeliveryKey, getSharedAliasKeyWork, saveSharedAliasKey]) {
      expect((fn as unknown as { middleware: unknown[] }).middleware).toEqual([state.middleware])
    }
  })
})
