import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { classifyInsertError, inboundDedupKey, normalizeMessageId } from '../src/lib/inbound-delivery'

const OWNER = '11111111-1111-4111-8111-111111111111'
const MEMBER = '22222222-2222-4222-8222-222222222222'
type Query = { table: string; op: 'select' | 'insert' | 'delete'; filters: Record<string, unknown>; payload?: unknown }

const state = vi.hoisted(() => ({
  jwk: '',
  delivered: new Set<string>(),
  dedupError: false,
  messageError: null as null | { code: string; message: string },
  attachmentError: false,
  members: [] as string[],
  failPutFor: '' as string,
  queries: [] as { table: string; op: string; filters: Record<string, unknown>; payload?: unknown }[],
  s3: vi.fn(),
  classify: vi.fn(),
}))

vi.mock('../src/lib/hetzner-s3.server', () => ({ s3Request: state.s3 }))
vi.mock('../src/lib/spam.server', () => ({ classifyIncoming: state.classify }))
vi.mock('../src/lib/shared-aliases.server', () => ({
  sharedAliasGroup: async () => (state.members.length > 0 ? { members: state.members } : null),
  groupMembers: (group: { members: string[] }) => group.members,
}))
vi.mock('../src/integrations/supabase/client.server', () => {
  const answer = (q: Query, single: boolean) => {
    state.queries.push(q)
    if (q.table === 'profiles') {
      return { data: { id: q.filters['id'], email: 'x@example.test', mailcripty_address: 'user@mailcripty.com', public_key_jwk: state.jwk }, error: null }
    }
    if (q.table === 'messages' && q.op === 'select') {
      if (state.dedupError) return { data: null, error: { code: '08006', message: 'down' } }
      return { data: state.delivered.has(String(q.filters['recipient_id'])) ? [{ id: 'old' }] : [], error: null }
    }
    if (q.table === 'messages' && q.op === 'insert') {
      if (state.messageError) return { data: null, error: state.messageError }
      const target = String((q.payload as { recipient_id: string }).recipient_id)
      state.delivered.add(target)
      return { data: { id: `msg-${target}` }, error: null }
    }
    if (q.table === 'attachments' && q.op === 'insert') {
      return { data: null, error: state.attachmentError ? { code: '57014', message: 'timeout' } : null }
    }
    return { data: single ? null : [], error: null }
  }
  const from = (table: string) => {
    const q: Query = { table, op: 'select', filters: {} }
    const api = {
      select: () => api,
      order: () => api,
      limit: () => api,
      eq: (key: string, value: unknown) => { q.filters[key] = value; return api },
      insert: (payload: unknown) => { q.op = 'insert'; q.payload = payload; return api },
      delete: () => { q.op = 'delete'; return api },
      maybeSingle: async () => answer(q, true),
      then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
        Promise.resolve(answer(q, false)).then(resolve, reject),
    }
    return api
  }
  return { supabaseAdmin: { from, rpc: async () => ({ data: OWNER, error: null }) } }
})

import { Route } from '../src/routes/api/public/inbound-email'

const mime = (messageId: string) =>
  [
    'From: Mittente <sender@example.test>',
    'To: user@mailcripty.com',
    'Subject: Prova',
    `Message-ID: <${messageId}>`,
    'MIME-Version: 1.0',
    'Content-Type: multipart/mixed; boundary="b1"',
    '',
    '--b1',
    'Content-Type: text/plain; charset=utf-8',
    '',
    'Ciao',
    '--b1',
    'Content-Type: application/pdf; name="doc.pdf"',
    'Content-Disposition: attachment; filename="doc.pdf"',
    'Content-Transfer-Encoding: base64',
    '',
    'JVBERi0xLjQK',
    '--b1--',
    '',
  ].join('\r\n')

async function post(messageId = 'abc@example.test') {
  const handlers = (Route.options as unknown as { server: { handlers: { POST: (ctx: { request: Request }) => Promise<Response> } } }).server.handlers
  return handlers.POST({
    request: new Request('https://mailcripty.com/api/public/inbound-email', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-mailcripty-secret': 'test-secret' },
      body: JSON.stringify({ to: 'user@mailcripty.com', from: 'bounce@example.test', rawMime: Buffer.from(mime(messageId)).toString('base64') }),
    }),
  })
}
const ops = (table: string, op: string) => state.queries.filter((q) => q.table === table && q.op === op)

beforeAll(async () => {
  const pair = await crypto.subtle.generateKey(
    { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['encrypt', 'decrypt'],
  )
  state.jwk = JSON.stringify(await crypto.subtle.exportKey('jwk', pair.publicKey))
  process.env['INBOUND_EMAIL_SECRET'] = 'test-secret'
})
beforeEach(() => {
  state.delivered.clear()
  state.dedupError = false
  state.messageError = null
  state.attachmentError = false
  state.members = []
  state.failPutFor = ''
  state.queries.length = 0
  state.classify.mockReset().mockResolvedValue(null)
  state.s3.mockReset().mockImplementation(async (method: string, key: string) => {
    if (method === 'PUT' && state.failPutFor && key.startsWith(state.failPutFor)) throw new Error('storage down')
    return new Response()
  })
})

describe('regole pure', () => {
  it('normalizza il Message-ID e ignora quelli vuoti', async () => {
    expect(normalizeMessageId(' <a@b> ')).toBe('a@b')
    expect(await inboundDedupKey('', 'a@b.c', 'd@e.f')).toBeNull()
  })
  it('la stessa consegna ha la stessa impronta, un destinatario diverso no', async () => {
    const key = await inboundDedupKey('<a@b>', 'S@x.test', 'u@mailcripty.com')
    expect(key).toMatch(/^[0-9a-f]{64}$/)
    expect(await inboundDedupKey('a@b', 's@x.test', 'U@mailcripty.com')).toBe(key)
    expect(await inboundDedupKey('a@b', 's@x.test', 'alias@mailcripty.com')).not.toBe(key)
  })
  it('distingue doppione, rifiuto della casella e guasto temporaneo', () => {
    expect(classifyInsertError('23505')).toBe('duplicate')
    expect(classifyInsertError('P0001')).toBe('permanent')
    expect(classifyInsertError('57014')).toBe('transient')
    expect(classifyInsertError(undefined)).toBe('transient')
  })
})

describe('consegna in ingresso tutto-o-niente', () => {
  it('salva messaggio e allegato insieme, con l’impronta della consegna', async () => {
    const res = await post()
    expect(res.status).toBe(200)
    const message = ops('messages', 'insert')[0]?.payload as { inbound_dedup_key: string; sender_email: string }
    expect(message.inbound_dedup_key).toMatch(/^[0-9a-f]{64}$/)
    expect(message.sender_email).toBe('sender@example.test')
    const rows = ops('attachments', 'insert')[0]?.payload as { message_id: string; storage_path: string }[]
    expect(rows).toHaveLength(1)
    expect(rows[0]?.message_id).toBe(`msg-${OWNER}`)
    expect(rows[0]?.storage_path).toMatch(/^hetzner:/)
  })
  it('archivio allegati guasto: 503 e nessun messaggio salvato', async () => {
    state.failPutFor = OWNER
    const res = await post()
    expect(res.status).toBe(503)
    expect(ops('messages', 'insert')).toHaveLength(0)
  })
  it('registrazione allegati fallita: 503, messaggio annullato e file rimosso', async () => {
    state.attachmentError = true
    const res = await post()
    expect(res.status).toBe(503)
    expect(ops('messages', 'delete')[0]?.filters['id']).toBe(`msg-${OWNER}`)
    expect(state.s3.mock.calls.map((call) => call[0])).toEqual(['PUT', 'DELETE'])
  })
  it('un ritentativo della stessa email non crea doppioni né nuove analisi', async () => {
    expect((await post()).status).toBe(200)
    state.queries.length = 0
    state.classify.mockClear()
    state.s3.mockClear()
    const again = await post()
    expect(again.status).toBe(200)
    expect(await again.json()).toEqual({ ok: true, duplicate: true })
    expect(ops('messages', 'insert')).toHaveLength(0)
    expect(state.classify).not.toHaveBeenCalled()
    expect(state.s3).not.toHaveBeenCalled()
  })
  it('un’email diversa dallo stesso mittente viene consegnata', async () => {
    await post('uno@example.test')
    const first = (ops('messages', 'insert')[0]?.payload as { inbound_dedup_key: string }).inbound_dedup_key
    state.delivered.clear()
    await post('due@example.test')
    expect((ops('messages', 'insert')[1]?.payload as { inbound_dedup_key: string }).inbound_dedup_key).not.toBe(first)
  })
  it('consegna simultanea: il doppione è accettato e il file caricato viene rimosso', async () => {
    state.messageError = { code: '23505', message: 'duplicate key' }
    const res = await post()
    expect(res.status).toBe(200)
    expect(state.s3.mock.calls.map((call) => call[0])).toEqual(['PUT', 'DELETE'])
  })
  it('casella piena o sospesa: 507, non un ritentativo infinito', async () => {
    state.messageError = { code: 'P0001', message: 'Spazio esaurito' }
    const res = await post()
    expect(res.status).toBe(507)
    expect(state.s3.mock.calls.map((call) => call[0])).toEqual(['PUT', 'DELETE'])
  })
  it('database non raggiungibile per il controllo doppioni: 503', async () => {
    state.dedupError = true
    expect((await post()).status).toBe(503)
    expect(ops('messages', 'insert')).toHaveLength(0)
  })
  it('alias condiviso: se una copia fallisce si riprova e chi l’ha già ricevuta non la riceve due volte', async () => {
    state.members = [OWNER, MEMBER]
    state.failPutFor = MEMBER
    expect((await post()).status).toBe(503)
    expect(ops('messages', 'insert').map((q) => (q.payload as { recipient_id: string }).recipient_id)).toEqual([OWNER])
    state.failPutFor = ''
    state.queries.length = 0
    expect((await post()).status).toBe(200)
    expect(ops('messages', 'insert').map((q) => (q.payload as { recipient_id: string }).recipient_id)).toEqual([MEMBER])
  })
  it('segreto errato: 401', async () => {
    process.env['INBOUND_EMAIL_SECRET'] = 'altro'
    expect((await post()).status).toBe(401)
    process.env['INBOUND_EMAIL_SECRET'] = 'test-secret'
  })
})
