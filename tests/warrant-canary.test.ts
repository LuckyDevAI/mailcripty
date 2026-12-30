import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ latest: null as unknown, reminded: null as unknown, inserts: [] as [string, any][] }))
const send = vi.hoisted(() => vi.fn(async () => ({ sent: true })))
vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => {
    let parse = (d: unknown) => d
    const chain = {
      middleware: () => chain,
      inputValidator: (fn: typeof parse) => ((parse = fn), chain),
      handler: (fn: (a: any) => unknown) => async (a: any) => fn({ ...a, data: parse(a?.data) }),
    }
    return chain
  },
}))
vi.mock('../src/lib/active-account-middleware', () => ({ requireActiveAccount: {} }))
vi.mock('@/lib/email-templates/send-email', () => ({ sendTemplateEmail: send }))
vi.mock('@/integrations/supabase/client.server', () => ({
  supabaseAdmin: {
    from: (table: string) => {
      const list = table === 'user_roles' ? [{ user_id: 'a' }] : [{ id: 'a', email: 'admin@example.com' }]
      const q: any = {
        select: () => q, order: () => q, limit: () => q, eq: () => q, in: () => q,
        maybeSingle: async () => ({ data: table === 'warrant_canary_reminders' ? state.reminded : state.latest, error: null }),
        insert: async (row: any) => (state.inserts.push([table, row]), { error: null }),
        then: (ok: (v: unknown) => unknown) => ok({ data: list, error: null }),
      }
      return q
    },
  },
}))

import { INITIAL_CANARY, canaryOverdue, dueCanaryReminder, nextCanary, romeToday } from '../src/lib/warrant-canary'
import { publishCanary, remindCanary } from '../src/lib/warrant-canary.server'
import { canaryRenewalInput, prepareCanaryRenewal, publishCanaryRenewal } from '../src/lib/warrant-canary.functions'

/** Stessi comandi OpenSSL mostrati all'amministratore. */
function sign(payload: string) {
  const dir = mkdtempSync(join(tmpdir(), 'canary-'))
  const run = (...args: string[]) => execFileSync('openssl', args, { cwd: dir, encoding: 'utf8' })
  writeFileSync(join(dir, 'canary.txt'), payload)
  run('genpkey', '-algorithm', 'ed25519', '-out', 'k.pem')
  run('pkey', '-in', 'k.pem', '-pubout', '-out', 'canary.pub')
  run('pkeyutl', '-sign', '-inkey', 'k.pem', '-rawin', '-in', 'canary.txt', '-out', 'canary.sig')
  return {
    signature: run('base64', '-A', '-in', 'canary.sig'),
    publicKey: readFileSync(join(dir, 'canary.pub'), 'utf8').split('\n')[1]!,
  }
}

beforeEach(() => {
  state.latest = null
  state.reminded = null
  state.inserts = []
  send.mockClear()
})

describe('Warrant Canary', () => {
  it('produce sempre gli stessi byte da firmare', () => {
    expect(nextCanary(INITIAL_CANARY, '2026-12-30').payload).toBe(
      'MAILCRIPTY WARRANT CANARY\nversion: 2\nissued: 2026-12-30\nexpires: 2027-01-29\n' +
        'statement-1: non ha ricevuto alcun ordine segreto che vieti di informarne gli utenti\n' +
        'statement-2: non ha ricevuto alcuna richiesta di inserire backdoor, indebolire la crittografia o consegnare chiavi crittografiche\n' +
        'statement-3: non ha consegnato ad alcuna autorità copie massive del database o dei messaggi\n' +
        'statement-4: non ha subito alcuna compromissione nota dei propri sistemi che abbia esposto dati degli utenti\n',
    )
  })

  it('risulta scaduto dal giorno dopo la data prevista', () => {
    expect(canaryOverdue('2026-10-07', '2026-10-07')).toBe(false)
    expect(canaryOverdue('2026-10-07', '2026-10-08')).toBe(true)
  })

  it('ricorda la scadenza sette giorni prima e il giorno stesso', () => {
    expect(dueCanaryReminder('2027-01-29', '2027-01-21')).toBeNull()
    expect(dueCanaryReminder('2027-01-29', '2027-01-22')).toBe('week')
    expect(dueCanaryReminder('2027-01-29', '2027-01-29')).toBe('due')
  })

  it('non si pubblica senza le quattro conferme, quella finale e la firma', () => {
    const ok = { version: 2, issuedOn: '2026-12-30', confirmations: [true, true, true, true], finalConfirmation: true, signature: 'A'.repeat(86) + '==' }
    expect(canaryRenewalInput.safeParse(ok).success).toBe(true)
    for (const bad of [{ confirmations: [true, true, false, true] }, { confirmations: [true, true, true] }, { finalConfirmation: false }, { signature: '' }]) {
      expect(canaryRenewalInput.safeParse({ ...ok, ...bad }).success).toBe(false)
    }
  })

  it('accetta solo la firma OpenSSL del testo di oggi', async () => {
    const next = nextCanary(INITIAL_CANARY, romeToday())
    const good = sign(next.payload)
    const other = sign(next.payload)
    const input = { version: 2, issuedOn: next.issuedOn, signature: good.signature }
    await expect(publishCanary(input, null, 'a')).rejects.toThrow('chiave pubblica')
    await expect(publishCanary(input, other.publicKey, 'a')).rejects.toThrow('non corrisponde')
    await expect(publishCanary({ ...input, issuedOn: '2026-01-01' }, good.publicKey, 'a')).rejects.toThrow('non è più attuale')
    expect(state.inserts).toEqual([])
    await publishCanary(input, good.publicKey, 'a')
    expect(state.inserts).toMatchObject([['warrant_canary_declarations', { version: 2, payload: next.payload, signature: good.signature }]])
  })

  it('riserva preparazione e pubblicazione agli amministratori', async () => {
    const context = { userId: 'x', supabase: { rpc: async () => ({ data: false, error: null }) } }
    const data = { version: 2, issuedOn: romeToday(), confirmations: [true, true, true, true], finalConfirmation: true, signature: 'A'.repeat(86) + '==' }
    await expect((prepareCanaryRenewal as any)({ context })).rejects.toThrow('amministratori')
    await expect((publishCanaryRenewal as any)({ context, data })).rejects.toThrow('amministratori')
    expect(state.inserts).toEqual([])
  })

  it('il lavoro giornaliero avvisa una volta e non rinnova', async () => {
    const now = new Date('2026-12-30T10:00:00Z')
    expect(await remindCanary(now)).toEqual({ sent: 1 })
    expect(state.inserts).toEqual([['warrant_canary_reminders', { version: 1, kind: 'due' }]])
    state.reminded = { version: 1 }
    expect(await remindCanary(now)).toEqual({ sent: 0 })
    expect(send).toHaveBeenCalledTimes(1)
  })
})
