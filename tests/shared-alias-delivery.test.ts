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
        return Object.assign(({ data }: { data: unknown }) => handler({
          data: parse(data), context: { userId: state.sender, supabase: {} },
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
      select: () => Promise.resolve({ data: state.assignments, error: state.assignmentError }),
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

import { getSharedAliasDeliveryTargets, sendSharedAliasEncryptedMessage } from '../src/lib/shared-aliases.functions'
import { decryptMessage, encryptMessage, exportKey, generateKeyPair, messageEnvelope } from '../src/lib/crypto'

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

async function request() {
  const { targets } = await getSharedAliasDeliveryTargets({ data: { address } })
  return {
    address,
    senderBlob: await encryptMessage(payload, await exportKey(senderKey.publicKey)),
    copies: await Promise.all(targets.map(async (t) => ({
      userId: t.id, publicKeyJwk: t.public_key_jwk, blob: await encryptMessage(payload, t.public_key_jwk),
    }))),
    scheduledAt: null, inReplyTo: null, threadId: null, hasAttachments: false,
  }
}

describe('shared alias internal encrypted delivery', () => {
  it('lets a non-member sender discover owner and assigned manager public keys through the twin address', async () => {
    const result = await getSharedAliasDeliveryTargets({ data: { address } })
    expect(result.targets.map((t) => t.id)).toEqual([state.owner, state.manager])
    expect(state.lookup).toHaveBeenCalledWith('lookup_recipient', { _address: address })
    expect(Object.keys(result.targets[0] ?? {}).sort()).toEqual(['id', 'public_key_jwk'])
  })

  it('delivers separately decryptable copies to both owner and manager, not the same envelope', async () => {
    const result = await sendSharedAliasEncryptedMessage({ data: await request() })
    expect(result.deliveries.map((d) => d.recipientId)).toEqual([state.owner, state.manager])
    for (const [id, key] of [[state.owner, ownerKey], [state.manager, managerKey]] as const) {
      const row = state.rows.find((r) => r['recipient_id'] === id)
      if (!row) throw new Error('Missing recipient copy')
      expect(row['key_id']).toMatch(/^[0-9a-f]{64}$/)
      const encrypted = messageEnvelope(String(row['iv']), String(row['ciphertext']), String(row['encrypted_aes_key']), String(row['key_id']))
      expect(await decryptMessage(encrypted, key.privateKey)).toBe(payload)
      await expect(decryptMessage(encrypted, senderKey.privateKey)).rejects.toThrow()
      expect(row['is_encrypted']).toBe(true)
      expect(row['plain_body']).toBeUndefined()
    }
    expect(state.rows[0]?.['encrypted_aes_key']).not.toBe(state.rows[1]?.['encrypted_aes_key'])
    expect(state.insert).toHaveBeenCalledTimes(1)
  })

  it('retains one sender copy and inbox-only manager copies', async () => {
    await sendSharedAliasEncryptedMessage({ data: await request() })
    expect(state.rows.filter((r) => r['sender_id'] === state.sender)).toHaveLength(1)
    expect(state.rows.find((r) => r['recipient_id'] === state.manager)?.['sender_id']).toBeNull()
    expect(state.rows.find((r) => r['recipient_id'] === state.manager)?.['sender_ciphertext']).toBeNull()
  })

  it('keeps the reply thread and original reply reference for every member', async () => {
    const threadId = '55555555-5555-4555-8555-555555555555'
    const inReplyTo = '66666666-6666-4666-8666-666666666666'
    await sendSharedAliasEncryptedMessage({ data: { ...await request(), threadId, inReplyTo } })
    expect(state.rows.map((r) => [r['thread_id'], r['in_reply_to']])).toEqual([[threadId, inReplyTo], [threadId, inReplyTo]])
  })

  it('marks every copy with the same schedule and returns a message id per attachment recipient', async () => {
    const scheduledAt = '2026-11-22T12:00:00.000Z'
    const result = await sendSharedAliasEncryptedMessage({ data: { ...await request(), scheduledAt, hasAttachments: true } })
    expect(state.rows.map((r) => [r['status'], r['scheduled_at'], r['has_attachments']])).toEqual([
      ['scheduled', scheduledAt, true], ['scheduled', scheduledAt, true],
    ])
    expect(new Set(result.deliveries.map((d) => d.messageId)).size).toBe(2)
    for (const d of result.deliveries) expect(state.rows.some((r) => r['id'] === d.messageId && r['recipient_id'] === d.recipientId)).toBe(true)
  })

  it('does not add shared recipients to an ordinary address', async () => {
    expect(await getSharedAliasDeliveryTargets({ data: { address: 'ordinary@mailcripty.com' } })).toEqual({ targets: [] })
  })

  it('rejects omitted manager copies instead of silently delivering only to the owner', async () => {
    const data = await request()
    data.copies = data.copies.filter((c) => c.userId === state.owner)
    await expect(sendSharedAliasEncryptedMessage({ data })).rejects.toThrow('destinatari')
    expect(state.rows).toHaveLength(0)
  })

  it('rejects nonmembers and duplicate recipients before writing', async () => {
    const data = await request()
    const first = data.copies[0]
    if (!first) throw new Error('Missing fixture')
    await expect(sendSharedAliasEncryptedMessage({ data: { ...data, copies: [...data.copies, { ...first, userId: state.sender }] } })).rejects.toThrow('destinatari')
    await expect(sendSharedAliasEncryptedMessage({ data: { ...data, copies: [first, first] } })).rejects.toThrow('destinatari')
    expect(state.rows).toHaveLength(0)
  })

  it('rechecks revoked sharing and rotated keys at send time', async () => {
    const data = await request()
    state.profiles = state.profiles.map((p) => ({ ...p, public_key_jwk: p.id === state.manager ? 'rotated' : p.public_key_jwk }))
    await expect(sendSharedAliasEncryptedMessage({ data })).rejects.toThrow('chiavi')
    state.assignments = []
    await expect(sendSharedAliasEncryptedMessage({ data })).rejects.toThrow('condivisioni')
    expect(state.rows).toHaveLength(0)
  })

  it('fails closed when a member has not created keys', async () => {
    state.profiles = state.profiles.filter((p) => p.id !== state.manager)
    await expect(getSharedAliasDeliveryTargets({ data: { address } })).rejects.toThrow('generato le chiavi')
  })

  it('fails closed on sharing query errors or a directory ownership mismatch', async () => {
    state.assignmentError = { message: 'Unavailable' }
    await expect(getSharedAliasDeliveryTargets({ data: { address } })).rejects.toThrow('non disponibili')
    state.assignmentError = null
    state.lookup.mockResolvedValue({ data: [{ id: state.sender }], error: null })
    await expect(getSharedAliasDeliveryTargets({ data: { address } })).rejects.toThrow('non disponibile')
  })

  it('verifies sender ownership and active-account middleware', async () => {
    state.resolveSender.mockRejectedValue(new Error('Mittente non autorizzato'))
    await expect(sendSharedAliasEncryptedMessage({ data: { ...await request(), from: 'forged@mailcripty.com' } })).rejects.toThrow('non autorizzato')
    expect(state.rows).toHaveLength(0)
    expect((sendSharedAliasEncryptedMessage as unknown as { middleware: unknown[] }).middleware).toEqual([state.middleware])
    expect((getSharedAliasDeliveryTargets as unknown as { middleware: unknown[] }).middleware).toEqual([state.middleware])
  })
})