import { describe, expect, it, vi } from 'vitest'
vi.mock('@tanstack/react-start', () => ({ createServerFn: () => ({ middleware() { return this }, handler(fn: (args: unknown) => unknown) { return fn } }) }))
vi.mock('../src/lib/active-account-middleware', () => ({ requireActiveAccount: {} }))
import { getCccNews } from '../src/lib/ccc-monitor.functions'

describe('Accesso al riepilogo CCC', () => {
  it.each([false, null])('un account non amministratore non legge alcuna notizia (%s)', async admin => {
    const from = vi.fn()
    const fn = getCccNews as unknown as (args: unknown) => Promise<unknown>
    await expect(fn({ context: { userId: 'test', supabase: { rpc: vi.fn().mockResolvedValue({ data: admin, error: null }), from } } })).rejects.toThrow('Accesso riservato agli amministratori')
    expect(from).not.toHaveBeenCalled()
  })
  it('un errore nella verifica dei permessi non concede accesso', async () => {
    const from = vi.fn()
    const fn = getCccNews as unknown as (args: unknown) => Promise<unknown>
    await expect(fn({ context: { userId: 'test', supabase: { rpc: vi.fn().mockResolvedValue({ data: true, error: new Error('offline') }), from } } })).rejects.toThrow()
    expect(from).not.toHaveBeenCalled()
  })
})
