import { beforeEach, describe, expect, it } from 'vitest'
import { recordDeliveryReport } from '@/lib/user-mail.server'

type Row = Record<string, unknown>
const tables: Record<string, Row[]> = {}
const keys: Record<string, string> = {
  external_delivery_reports: 'event_id', account_moderation: 'user_id', external_send_log: 'provider_message_id',
}

// Finto database in memoria: solo le operazioni usate dal registro dei reclami.
function from(table: string) {
  const filters: ((r: Row) => boolean)[] = []
  let head = false
  const rows = () => (tables[table] ?? []).filter((r) => filters.every((f) => f(r)))
  const q: Record<string, unknown> = {
    select: (_c: string, o?: { head?: boolean }) => { head = Boolean(o?.head); return q },
    eq: (c: string, v: unknown) => { filters.push((r) => r[c] === v); return q },
    gte: (c: string, v: string) => { filters.push((r) => String(r[c]) >= v); return q },
    not: (c: string) => { filters.push((r) => r[c] != null); return q },
    order: () => q,
    limit: () => q,
    maybeSingle: async () => ({ data: rows().at(-1) ?? null, error: null }),
    upsert: async (row: Row, o: { ignoreDuplicates?: boolean }) => {
      const list = (tables[table] ??= [])
      const key = keys[table] ?? 'id'
      const existing = list.find((r) => r[key] === row[key])
      if (!existing) list.push({ created_at: new Date(now).toISOString(), ...row })
      else if (!o.ignoreDuplicates) Object.assign(existing, row)
      return { error: null }
    },
    then: (resolve: (v: unknown) => unknown) =>
      Promise.resolve(head ? { count: rows().length, error: null } : { data: rows(), error: null }).then(resolve),
  }
  return q
}
const admin = { from } as never

const user = '083da989-e27f-482d-872e-41ef85e0fdf3'
let now = Date.parse('2026-12-14T10:00:00.000Z')
const complaint = (eventId: string, messageId = 'msg-1', recipient = 'x@example.com') =>
  recordDeliveryReport(admin, { eventId, kind: 'complaint', providerMessageId: messageId, recipient, nowMs: now })
const paused = () => tables['account_moderation']?.[0]?.['external_send_paused'] === true

beforeEach(() => {
  now = Date.parse('2026-12-14T10:00:00.000Z')
  for (const k of Object.keys(tables)) delete tables[k]
  tables['external_send_log'] = [{ provider_message_id: 'msg-1', user_id: user }]
})

describe('reclami spam attribuiti a chi ha spedito', () => {
  it('la terza segnalazione in 30 giorni sospende l’invio esterno', async () => {
    expect((await complaint('e1')).paused).toBe(false)
    expect((await complaint('e2')).paused).toBe(false)
    expect(await complaint('e3')).toEqual({ userId: user, paused: true })
    expect(paused()).toBe(true)
  })
  it('la stessa segnalazione riconsegnata non conta due volte', async () => {
    await complaint('e1'); await complaint('e1'); await complaint('e1')
    expect(tables['external_delivery_reports']).toHaveLength(1)
    expect(paused()).toBe(false)
  })
  it('gli indirizzi inesistenti vengono registrati ma non sospendono', async () => {
    for (const id of ['b1', 'b2', 'b3', 'b4']) {
      await recordDeliveryReport(admin, { eventId: id, kind: 'bounce', providerMessageId: 'msg-1', recipient: 'x@example.com', nowMs: now })
    }
    expect(tables['external_delivery_reports']).toHaveLength(4)
    expect(paused()).toBe(false)
  })
  it('le segnalazioni più vecchie di 30 giorni non contano', async () => {
    await complaint('e1'); await complaint('e2')
    now += 31 * 24 * 60 * 60 * 1000
    expect((await complaint('e3')).paused).toBe(false)
  })
  it('dopo la riattivazione dell’admin il conteggio riparte', async () => {
    await complaint('e1'); await complaint('e2'); await complaint('e3')
    now += 60 * 60 * 1000
    Object.assign(tables['account_moderation']![0]!, { external_send_paused: false, external_send_resumed_at: new Date(now).toISOString() })
    now += 60 * 60 * 1000
    expect((await complaint('e4')).paused).toBe(false)
  })
  it('senza riferimento al messaggio risale al mittente più recente verso quel destinatario', async () => {
    tables['messages'] = [{ sender_id: user, external_address: 'y@example.com', direction: 'outbound', created_at: new Date(now).toISOString() }]
    expect((await complaint('e1', 'sconosciuto', 'Y@example.com')).userId).toBe(user)
  })
  it('una segnalazione non attribuibile non tocca nessun account', async () => {
    expect(await complaint('e1', 'sconosciuto', 'nessuno@example.com')).toEqual({ userId: null, paused: false })
    expect(tables['external_delivery_reports']).toBeUndefined()
  })
})
