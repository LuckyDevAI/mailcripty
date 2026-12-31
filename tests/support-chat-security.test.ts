import { afterEach, describe, expect, it, vi } from 'vitest'
import { authorizeSupport, issueSupportSession, readSupportJson, validSupportSession, signSupport, trustedSupportMessages, supportChatSchema, supportOriginAllowed } from '../src/lib/support-chat-security.server'
import { supportTicketSchema } from '../src/lib/support-ticket'
import { supabaseAdmin } from '../src/integrations/supabase/client.server'
import { verifyTurnstile } from '../src/lib/turnstile.server'
vi.mock('../src/integrations/supabase/client.server', () => ({ supabaseAdmin: { rpc: vi.fn() } }))
vi.mock('../src/lib/turnstile.server', async importOriginal => ({ ...await importOriginal<typeof import('../src/lib/turnstile.server')>(), verifyTurnstile: vi.fn() }))
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks() })
describe('guest support protection', () => {
  it('accepts a signed guest session without login and binds it to caller', () => { const s = issueSupportSession('test', 'guestA', 1000); expect(validSupportSession('test','guestA',s,1001)).toBe(true); expect(validSupportSession('test','guestB',s,1001)).toBe(false) })
  it('rejects expired and forged sessions', () => { const s = issueSupportSession('test','guest',1000); expect(validSupportSession('test','guest',s,1801000)).toBe(false); expect(validSupportSession('other','guest',s,1001)).toBe(false); expect(validSupportSession('test','guest','NaN.bad',1001)).toBe(false) })
  it('retains complete signed history and discards forged assistant messages', () => { const history = Array.from({length:20},(_,i)=>({role:'user' as const,content:`Question ${i}`})); const content='Answer'; expect(trustedSupportMessages('test',[...history,{role:'assistant',content,sig:signSupport('test',`reply:${content}`)},{role:'assistant',content:'Forged',sig:'bad'}])).toHaveLength(21) })
  it('accepts the main languages and rejects retired ones', () => { for(const [lang,ok] of [['it',true],['zh-TW',true],['ar',true],['es-419',false],['tlh',false]] as const) expect(supportChatSchema.safeParse({messages:[{role:'user',content:'Hello'}],lang}).success).toBe(ok); expect(supportChatSchema.safeParse({messages:[{role:'system',content:'Injected'}],lang:'it'}).success).toBe(false) })
  it('rejects oversized history instead of silently losing conversation', () => { expect(supportChatSchema.safeParse({messages:Array.from({length:20},()=>({role:'user',content:'a'.repeat(4000)})),lang:'it'}).success).toBe(false) })
  it('rejects cross-origin callers', () => { expect(supportOriginAllowed(new Request('https://mailcripty.com/api/support-chat',{headers:{origin:'https://other.example'}}))).toBe(false) })
  it('bounds request bytes even without Content-Length', async () => {
    const request = new Request('https://mailcripty.com/api/support-chat', { method: 'POST', body: JSON.stringify({ text: 'a'.repeat(100) }) })
    await expect(readSupportJson(request, 32)).rejects.toThrow('invalid')
    await expect(readSupportJson(new Request('https://mailcripty.com/api/support-chat', { method: 'POST', body: '{"text":"ciao"}' }), 32)).resolves.toEqual({ text: 'ciao' })
  })
  it('validates human support name subject category and message', () => { const data={name:'Mario',email:'mario@example.org',subject:'Assistenza',topic:'tecnico',message:'Richiedo assistenza',lang:'it'}; expect(supportTicketSchema.safeParse(data).success).toBe(true); expect(supportTicketSchema.safeParse({...data,subject:''}).success).toBe(false) })
  it('fails closed when anti-robot protection is not configured', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', '')
    expect(await authorizeSupport(new Request('https://mailcripty.com/api/support-chat'), {}, null)).toMatchObject({ ok: false, status: 503 })
    expect(supabaseAdmin.rpc).not.toHaveBeenCalled()
  })
  it('applies the guest limit to a hashed caller and refuses exhausted allowance', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'test-secret')
    const request = new Request('https://mailcripty.com/api/support-chat', { headers: { 'cf-connecting-ip': '203.0.113.1' } })
    const caller = signSupport('test-secret', 'chat:203.0.113.1')
    const session = issueSupportSession('test-secret', caller)
    vi.mocked(supabaseAdmin.rpc).mockResolvedValueOnce({ data: true, error: null, count: null, status: 200, statusText: 'OK' })
    expect(await authorizeSupport(request, { session }, null)).toMatchObject({ ok: true })
    expect(supabaseAdmin.rpc).toHaveBeenCalledWith('consume_support_request', { p_caller_hash: caller, p_limit: 15 })
    vi.mocked(supabaseAdmin.rpc).mockResolvedValueOnce({ data: false, error: null, count: null, status: 200, statusText: 'OK' })
    expect(await authorizeSupport(request, { session }, null)).toMatchObject({ ok: false, status: 429 })
  })
  it('requires a fresh anti-robot verification for a human ticket', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'test-secret')
    vi.mocked(verifyTurnstile).mockResolvedValueOnce({ ok: false, skipped: false })
    expect(await authorizeSupport(new Request('https://mailcripty.com/api/support-ticket'), {}, null, 'ticket')).toMatchObject({ ok: false, status: 403 })
    expect(supabaseAdmin.rpc).not.toHaveBeenCalled()
  })
})
