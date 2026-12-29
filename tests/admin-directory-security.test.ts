import { beforeEach, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ allowed: false, columns: '', after: '', privilegedReads: 0 }))
vi.mock('@tanstack/react-start', () => ({ createServerFn: () => {
  let parse = (value: unknown) => value
  const builder = {
    middleware: () => builder,
    inputValidator: (validator: typeof parse) => { parse = validator; return builder },
    handler: (handler: (arg: unknown) => unknown) => ({ data }: { data: unknown }) => handler({ data: parse(data), context: { supabase: { rpc: async () => ({ data: state.allowed }) }, userId: '11111111-1111-4111-8111-111111111111' } }),
  }
  return builder
} }))
vi.mock('../src/lib/active-account-middleware', () => ({ requireActiveAccount: {} }))
vi.mock('../src/integrations/supabase/client.server', () => ({ supabaseAdmin: {
  from: () => {
    state.privilegedReads++
    const query = {
      select: (columns: string) => { state.columns = columns; return query },
      order: () => query, limit: () => query,
      gt: (_column: string, after: string) => { state.after = after; return query },
      then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(resolve),
    }
    return query
  },
} }))
import { adminProfileDirectory } from '../src/lib/admin-users.functions'
const call = (after: string | null = null) => (adminProfileDirectory as unknown as (input: { data: { after: string | null } }) => Promise<unknown>)({ data: { after } })
beforeEach(() => { state.allowed = false; state.columns = ''; state.after = ''; state.privilegedReads = 0 })
it('rifiuta un non amministratore prima di leggere i profili', async () => {
  await expect(call()).rejects.toThrow('Forbidden')
  expect(state.privilegedReads).toBe(0)
})
it('restituisce soltanto identità e data, mai chiavi protette', async () => {
  state.allowed = true
  await call()
  expect(state.columns).toBe('id, email, created_at')
})
it('applica il cursore per leggere pagine successive senza duplicati', async () => {
  state.allowed = true
  await call('22222222-2222-4222-8222-222222222222')
  expect(state.after).toBe('22222222-2222-4222-8222-222222222222')
})