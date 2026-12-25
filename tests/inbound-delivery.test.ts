import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  INBOUND_STALE_MS,
  classifyInsertError,
  exceedsAttachmentLimits,
  inboundDedupKey,
  inboundRowState,
  normalizeMessageId,
  undeliveredNotice,
  withHtmlNotice,
} from '../src/lib/inbound-delivery'

const OWNER = '11111111-1111-4111-8111-111111111111'
const MEMBER = '22222222-2222-4222-8222-222222222222'
type Query = { table: string; op: 'select' | 'insert' | 'delete' | 'update'; filters: Record<string, unknown>; payload?: unknown }
type Row = { id: string; recipient_id: string; inbound_dedup_key: string; created_at: string; inbound_completed_at: string | null }

const state = vi.hoisted(() => ({
  jwk: '' as string | null,
  rows: [] as { id: string; recipient_id: string; inbound_dedup_key: string; created_at: string; inbound_completed_at: string | null }[],
  attachmentRows: [] as { message_id: string; storage_path: string }[],
  nextId: 1,
  dedupError: false,
  messageError: null as null | { code: string; message: string },
  attachmentError: false,
  completeError: false,
  rpcError: false,
  aliasError: false,
  unknownRecipient: false,
  mimeFails: false,
  members: [] as string[],
  failPutFor: '' as string,
  queries: [] as { table: string; op: string; filters: Record<string, unknown>; payload?: unknown }[],
  s3: vi.fn(),
  classify: vi.fn(),
}))

vi.mock('postal-mime', async (original) => {
  const real = (await original()) as { default: { parse: (input: unknown) => Promise<unknown> } }
  return {
    default: {
      parse: (input: unknown) => (state.mimeFails ? Promise.reject(new Error('broken MIME')) : real.default.parse(input)),
    },
  }
})
vi.mock('../src/lib/hetzner-s3.server', () => ({ s3Request: state.s3 }))
vi.mock('../src/lib/spam.server', () => ({ classifyIncoming: state.classify }))
vi.mock('../src/lib/shared-aliases.server', () => ({
  sharedAliasGroup: async () => (state.members.length > 0 ? { members: state.members } : null),
  groupMembers: (group: { members: string[] }) => group.members,
}))
vi.mock('../src/integrations/supabase/client.server', () => {
  const down = { code: '08006', message: 'down' }
  const answer = (q: Query, single: boolean) => {
    state.queries.push(q)
    if (q.table === 'profiles') {
      return { data: { id: q.filters['id'], email: 'x@example.test', mailcripty_address: 'user@mailcripty.com', public_key_jwk: state.jwk }, error: null }
    }
    if (q.table === 'user_aliases' && state.aliasError) return { data: null, error: down }
    if (q.table === 'messages' && q.op === 'select') {
      if (state.dedupError) return { data: null, error: down }
      return {
        data: state.rows.filter((row) => row.recipient_id === q.filters['recipient_id'] && row.inbound_dedup_key === q.filters['inbound_dedup_key']),
        error: null,
      }
    }
    if (q.table === 'messages' && q.op === 'insert') {
      if (state.messageError) return { data: null, error: state.messageError }
      const payload = q.payload as { recipient_id: string; inbound_dedup_key: string; inbound_completed_at: string | null }
      if (state.rows.some((row) => row.recipient_id === payload.recipient_id && row.inbound_dedup_key === payload.inbound_dedup_key)) {
        return { data: null, error: { code: '23505', message: 'duplicate key' } }
      }
      const id = `msg-${state.nextId++}`
      state.rows.push({ id, recipient_id: payload.recipient_id, inbound_dedup_key: payload.inbound_dedup_key, created_at: new Date().toISOString(), inbound_completed_at: payload.inbound_completed_at })
      return { data: { id }, error: null }
    }
    if (q.table === 'messages' && q.op === 'update') {
      if (state.completeError) return { data: null, error: down }
      const row = state.rows.find((item) => item.id === q.filters['id'])
      if (row) Object.assign(row, q.payload)
      return { data: null, error: null }
    }
    if (q.table === 'messages' && q.op === 'delete') {
      state.rows = state.rows.filter((row) => row.id !== q.filters['id'])
      return { data: null, error: null }
    }
    if (q.table === 'attachments' && q.op === 'insert') {
      if (state.attachmentError) return { data: null, error: { code: '57014', message: 'timeout' } }
      state.attachmentRows.push(...(q.payload as { message_id: string; storage_path: string }[]))
      return { data: null, error: null }
    }
    if (q.table === 'attachments' && q.op === 'select') {
      return { data: state.attachmentRows.filter((row) => row.message_id === q.filters['message_id']), error: null }
    }
    if (q.table === 'attachments' && q.op === 'delete') {
      state.attachmentRows = state.attachmentRows.filter((row) => row.message_id !== q.filters['message_id'])
      return { data: null, error: null }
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
      update: (payload: unknown) => { q.op = 'update'; q.payload = payload; return api },
      delete: () => { q.op = 'delete'; return api },
      maybeSingle: async () => answer(q, true),
      then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
        Promise.resolve(answer(q, false)).then(resolve, reject),
    }
    return api
  }
  const rpc = async () =>
    state.rpcError ? { data: null, error: down } : { data: state.unknownRecipient ? null : OWNER, error: null }
  return { supabaseAdmin: { from, rpc } }
})

import { Route } from '../src/routes/api/public/inbound-email'

type File = { name: string; type?: string; b64?: string }
const PDF: File = { name: 'doc.pdf', type: 'application/pdf', b64: 'JVBERi0xLjQK' }
const mime = (opts: { messageId?: string | null; body?: string; files?: File[] } = {}) => {
  const files = opts.files ?? [PDF]
  const lines = ['From: Mittente <sender@example.test>', 'To: user@mailcripty.com', 'Subject: Prova', 'Date: Fri, 25 Dec 2026 10:00:00 +0000']
  if (opts.messageId !== null) lines.push(`Message-ID: <${opts.messageId ?? 'abc@example.test'}>`)
  lines.push('MIME-Version: 1.0', 'Content-Type: multipart/mixed; boundary="b1"', '', '--b1', 'Content-Type: text/plain; charset=utf-8', '', opts.body ?? 'Ciao')
  for (const file of files) {
    lines.push('--b1', `Content-Type: ${file.type ?? 'application/octet-stream'}; name="${file.name}"`, `Content-Disposition: attachment; filename="${file.name}"`, 'Content-Transfer-Encoding: base64', '', file.b64 ?? 'QUJD')
  }
  lines.push('--b1--', '')
  return lines.join('\r\n')
}

async function send(body: Record<string, unknown>) {
  const handlers = (Route.options as unknown as { server: { handlers: { POST: (ctx: { request: Request }) => Promise<Response> } } }).server.handlers
  return handlers.POST({
    request: new Request('https://mailcripty.com/api/public/inbound-email', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-mailcripty-secret': 'test-secret' },
      body: JSON.stringify({ to: 'user@mailcripty.com', from: 'bounce@example.test', ...body }),
    }),
  })
}
const post = (opts: Parameters<typeof mime>[0] | string = {}) =>
  send({ rawMime: Buffer.from(mime(typeof opts === 'string' ? { messageId: opts } : opts)).toString('base64') })
const ops = (table: string, op: string) => state.queries.filter((q) => q.table === table && q.op === op)
const s3Methods = () => state.s3.mock.calls.map((call) => call[0])
let goodJwk = ''

beforeAll(async () => {
  const pair = await crypto.subtle.generateKey(
    { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['encrypt', 'decrypt'],
  )
  goodJwk = JSON.stringify(await crypto.subtle.exportKey('jwk', pair.publicKey))
  process.env['INBOUND_EMAIL_SECRET'] = 'test-secret'
})
beforeEach(() => {
  Object.assign(state, {
    jwk: goodJwk, rows: [], attachmentRows: [], nextId: 1, dedupError: false, messageError: null,
    attachmentError: false, completeError: false, rpcError: false, aliasError: false,
    unknownRecipient: false, mimeFails: false, members: [], failPutFor: '',
  })
  state.queries.length = 0
  state.classify.mockReset().mockResolvedValue(null)
  state.s3.mockReset().mockImplementation(async (method: string, key: string) => {
    if (method === 'PUT' && state.failPutFor && key.startsWith(state.failPutFor)) throw new Error('storage down')
    return new Response()
  })
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})

describe('regole pure', () => {
  const base = { messageId: '<a@b>', from: 'S@x.test', to: 'u@mailcripty.com', subject: 'Oggetto', date: '2026-12-25T10:00:00.000Z', text: 'Ciao', attachmentDigests: ['aa'] }
  it('normalizza il Message-ID', () => {
    expect(normalizeMessageId(' <a@b> ')).toBe('a@b')
    expect(normalizeMessageId('')).toBe('')
  })
  it('la stessa consegna ha la stessa impronta, un destinatario diverso no', async () => {
    const key = await inboundDedupKey(base)
    expect(key).toMatch(/^[0-9a-f]{64}$/)
    expect(await inboundDedupKey({ ...base, messageId: 'a@b', from: 's@x.test', to: 'U@mailcripty.com' })).toBe(key)
    expect(await inboundDedupKey({ ...base, to: 'alias@mailcripty.com' })).not.toBe(key)
  })
  it('punto 5: l’impronta esiste anche senza Message-ID e cambia con oggetto, data, testo e allegati', async () => {
    const noId = { ...base, messageId: '' }
    const key = await inboundDedupKey(noId)
    expect(key).toMatch(/^[0-9a-f]{64}$/)
    expect(await inboundDedupKey({ ...noId })).toBe(key)
    for (const change of [{ subject: 'Altro' }, { date: '2026-12-25T10:00:01.000Z' }, { text: 'Ciao!' }, { attachmentDigests: ['bb'] }, { attachmentDigests: [] }]) {
      expect(await inboundDedupKey({ ...noId, ...change })).not.toBe(key)
    }
    expect(await inboundDedupKey({ ...base, text: 'Email diversa, stesso Message-ID' })).not.toBe(await inboundDedupKey(base))
  })
  it('punto 2: solo una consegna completata è un doppione; incompleta recente = in corso, oltre 5 minuti = da rimuovere', () => {
    const now = Date.parse('2026-12-25T12:00:00Z')
    const at = (ms: number) => new Date(now - ms).toISOString()
    expect(inboundRowState(null, now)).toBe('none')
    expect(inboundRowState({ created_at: at(60_000), inbound_completed_at: at(59_000) }, now)).toBe('complete')
    expect(inboundRowState({ created_at: at(INBOUND_STALE_MS - 1000), inbound_completed_at: null }, now)).toBe('pending')
    expect(inboundRowState({ created_at: at(INBOUND_STALE_MS + 1000), inbound_completed_at: null }, now)).toBe('stale')
  })
  it('punto 1: limiti di 20 file e 25 MB', () => {
    expect(exceedsAttachmentLimits(20, 25 * 1024 * 1024)).toBe(false)
    expect(exceedsAttachmentLimits(21, 10)).toBe(true)
    expect(exceedsAttachmentLimits(1, 25 * 1024 * 1024 + 1)).toBe(true)
  })
  it('punto 1: l’avviso elenca i file non consegnati e non lascia passare HTML nel nome', () => {
    expect(undeliveredNotice([])).toBeNull()
    const notice = undeliveredNotice([{ filename: '<b>x</b>.exe', reason: 'blocked' }, { filename: 'rotto.pdf', reason: 'unreadable' }])
    expect(notice?.text).toContain('<b>x</b>.exe')
    expect(notice?.text).toContain('rotto.pdf')
    expect(notice?.html).not.toContain('<b>x</b>')
    expect(withHtmlNotice('<html><body class="a"><p>Ciao</p></body></html>', '<div>N</div>')).toBe('<html><body class="a"><div>N</div><p>Ciao</p></body></html>')
    expect(withHtmlNotice('<p>Ciao</p>', '<div>N</div>')).toBe('<div>N</div><p>Ciao</p>')
    expect(withHtmlNotice('', '<div>N</div>')).toBe('')
  })
  it('distingue rifiuto della casella e guasto temporaneo', () => {
    expect(classifyInsertError('P0001')).toBe('permanent')
    expect(classifyInsertError('57014')).toBe('transient')
    expect(classifyInsertError(undefined)).toBe('transient')
  })
})

describe('consegna in ingresso tutto-o-niente', () => {
  it('salva messaggio e allegato insieme e segna la consegna completata solo alla fine', async () => {
    const res = await post()
    expect(res.status).toBe(200)
    const message = ops('messages', 'insert')[0]?.payload as { inbound_dedup_key: string; sender_email: string; inbound_completed_at: null }
    expect(message.inbound_dedup_key).toMatch(/^[0-9a-f]{64}$/)
    expect(message.inbound_completed_at).toBeNull()
    expect(message.sender_email).toBe('sender@example.test')
    const rows = ops('attachments', 'insert')[0]?.payload as { message_id: string; storage_path: string }[]
    expect(rows).toHaveLength(1)
    expect(rows[0]?.message_id).toBe('msg-1')
    expect(rows[0]?.storage_path).toMatch(/^hetzner:/)
    expect(state.rows[0]?.inbound_completed_at).toEqual(expect.any(String))
    const order = state.queries.filter((q) => q.op !== 'select').map((q) => `${q.table}:${q.op}`)
    expect(order).toEqual(['messages:insert', 'attachments:insert', 'messages:update'])
  })
  it('archivio allegati guasto: 503 e nessun messaggio salvato', async () => {
    state.failPutFor = OWNER
    expect((await post()).status).toBe(503)
    expect(ops('messages', 'insert')).toHaveLength(0)
  })
  it('registrazione allegati fallita: 503, messaggio annullato e file rimosso', async () => {
    state.attachmentError = true
    expect((await post()).status).toBe(503)
    expect(state.rows).toHaveLength(0)
    expect(s3Methods()).toEqual(['PUT', 'DELETE'])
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
  it('casella piena o sospesa: 507, non un ritentativo infinito', async () => {
    state.messageError = { code: 'P0001', message: 'Spazio esaurito' }
    expect((await post()).status).toBe(507)
    expect(s3Methods()).toEqual(['PUT', 'DELETE'])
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
    expect(state.rows.map((row) => row.recipient_id)).toEqual([OWNER])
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

describe('punto 1: allegati mai persi in silenzio', () => {
  it('chiave pubblica mancante: 503 e nulla salvato', async () => {
    state.jwk = null
    expect((await post()).status).toBe(503)
    expect(ops('messages', 'insert')).toHaveLength(0)
    expect(state.s3).not.toHaveBeenCalled()
  })
  it('cifratura fallita: 503 e nulla salvato', async () => {
    state.jwk = '{"kty":"RSA","n":"x","e":"AQAB"}'
    expect((await post()).status).toBe(503)
    expect(ops('messages', 'insert')).toHaveLength(0)
    expect(state.s3).not.toHaveBeenCalled()
  })
  it('più di 20 file: 413 senza tagliare a 20 e senza salvare', async () => {
    const files = Array.from({ length: 21 }, (_, i) => ({ name: `f${i}.txt`, type: 'application/pdf' }))
    expect((await post({ files })).status).toBe(413)
    expect(ops('messages', 'insert')).toHaveLength(0)
    expect(state.s3).not.toHaveBeenCalled()
    expect((await post({ files: files.slice(0, 20) })).status).toBe(200)
    expect(state.attachmentRows).toHaveLength(20)
  })
  it('più di 20 file anche dal ripiego del Worker: 413, non 400', async () => {
    const attachments = Array.from({ length: 21 }, (_, i) => ({ filename: `f${i}.pdf`, mime: 'application/pdf', data: 'QUJD' }))
    expect((await send({ subject: 'x', text: 'Ciao', attachments })).status).toBe(413)
  })
  it('allegato bloccato: il messaggio arriva con un avviso e con gli altri allegati', async () => {
    const res = await post({ files: [PDF, { name: 'run.exe' }] })
    expect(res.status).toBe(200)
    const message = ops('messages', 'insert')[0]?.payload as { plain_body: string; has_attachments: boolean }
    expect(message.plain_body).toContain('allegati non consegnati')
    expect(message.plain_body).toContain('run.exe')
    expect(message.plain_body).toContain('Ciao')
    expect(message.has_attachments).toBe(true)
    expect(state.attachmentRows).toHaveLength(1)
  })
  it('allegato illeggibile: il messaggio arriva con un avviso', async () => {
    const res = await send({ subject: 'x', text: 'Ciao', attachments: [{ filename: 'rotto.pdf', mime: 'application/pdf', data: 'A' }] })
    expect(res.status).toBe(200)
    const message = ops('messages', 'insert')[0]?.payload as { plain_body: string; has_attachments: boolean }
    expect(message.plain_body).toContain('rotto.pdf')
    expect(message.plain_body).toContain('illeggibile')
    expect(message.has_attachments).toBe(false)
  })
  it('nessun avviso quando tutti gli allegati sono consegnati', async () => {
    await post()
    expect((ops('messages', 'insert')[0]?.payload as { plain_body: string }).plain_body).toBe('Ciao')
  })
})

describe('punto 2: consegna completata', () => {
  it('consegna incompleta e recente: 503, nessuna seconda copia', async () => {
    await post()
    ;(state.rows[0] as Row).inbound_completed_at = null
    state.queries.length = 0
    expect((await post()).status).toBe(503)
    expect(ops('messages', 'insert')).toHaveLength(0)
    expect(state.rows).toHaveLength(1)
  })
  it('consegna incompleta ferma da oltre 5 minuti: rimossa con i suoi file e ripetuta', async () => {
    await post()
    const stale = state.rows[0] as Row
    stale.inbound_completed_at = null
    stale.created_at = new Date(Date.now() - INBOUND_STALE_MS - 1000).toISOString()
    const oldKey = state.s3.mock.calls[0]?.[1] as string
    state.s3.mockClear()
    const res = await post()
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(state.s3.mock.calls).toContainEqual(['DELETE', oldKey])
    expect(state.rows.map((row) => row.id)).toEqual(['msg-2'])
    expect(state.rows[0]?.inbound_completed_at).toEqual(expect.any(String))
    expect(state.attachmentRows.map((row) => row.message_id)).toEqual(['msg-2'])
  })
  it('segno di completamento non riuscito: 503 e consegna annullata', async () => {
    state.completeError = true
    expect((await post()).status).toBe(503)
    expect(state.rows).toHaveLength(0)
    expect(state.attachmentRows).toHaveLength(0)
    expect(s3Methods()).toEqual(['PUT', 'DELETE'])
  })
  it('tentativo simultaneo arrivato prima ma non ancora completato: 503, non «doppione»', async () => {
    state.messageError = { code: '23505', message: 'duplicate key' }
    expect((await post()).status).toBe(503)
    expect(s3Methods()).toEqual(['PUT', 'DELETE'])
  })
})

describe('punto 3: destinatario', () => {
  it('errore del database nella ricerca: 503, non 404', async () => {
    state.rpcError = true
    expect((await post()).status).toBe(503)
  })
  it('errore in una ricerca successiva (alias): 503, non 404', async () => {
    state.unknownRecipient = true
    state.aliasError = true
    expect((await post()).status).toBe(503)
  })
  it('tutte le ricerche riuscite senza risultato: 404', async () => {
    state.unknownRecipient = true
    expect((await post()).status).toBe(404)
    expect(ops('organizations', 'select').length + ops('org_domains', 'select').length).toBeGreaterThan(0)
  })
})

describe('punto 4: MIME', () => {
  it('analisi del MIME fallita: 503 e nulla salvato', async () => {
    state.mimeFails = true
    expect((await post()).status).toBe(503)
    expect(ops('messages', 'insert')).toHaveLength(0)
  })
})

describe('punto 4: contenuto vuoto', () => {
  it('nessun MIME, testo, oggetto o allegato: 400 e nulla salvato', async () => {
    expect((await send({})).status).toBe(400)
    expect((await send({ rawMime: '', text: '  ' })).status).toBe(400)
    expect(ops('messages', 'insert')).toHaveLength(0)
  })
})

describe('punto 5: doppioni', () => {
  it('senza Message-ID il ritentativo è riconosciuto', async () => {
    expect((await post({ messageId: null })).status).toBe(200)
    expect(await (await post({ messageId: null })).json()).toEqual({ ok: true, duplicate: true })
    expect(state.rows).toHaveLength(1)
  })
  it('email diversa con stesso Message-ID, mittente e destinatario: consegnata', async () => {
    await post({ body: 'Prima email' })
    expect(await (await post({ body: 'Seconda email, diversa' })).json()).toEqual({ ok: true })
    await post({ body: 'Prima email', files: [PDF, { name: 'altro.pdf', type: 'application/pdf' }] })
    expect(state.rows).toHaveLength(3)
  })
})
