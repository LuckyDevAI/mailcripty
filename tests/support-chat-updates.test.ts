import { afterEach, expect, it, vi } from 'vitest'
import { SUPPORT_PROMPT } from '../src/lib/support-chat-prompt.server'
import { handleSupportChat } from '../src/routes/api/support-chat'
import { streamChatCompletion } from '@lovable.dev/ai-gateway'

vi.mock('@lovable.dev/ai-gateway', () => ({
  GatewayError: class extends Error {},
  streamChatCompletion: vi.fn(),
}))
vi.mock('../src/lib/support-chat-security.server', async importOriginal => ({
  ...await importOriginal<typeof import('../src/lib/support-chat-security.server')>(),
  supportCaller: vi.fn().mockResolvedValue(null),
  authorizeSupport: vi.fn().mockResolvedValue({ ok: true, key: 'test-only', session: 'guest-test' }),
}))
afterEach(() => vi.clearAllMocks())

it('passes the updated public information to the model through the guest support handler', async () => {
  vi.mocked(streamChatCompletion).mockResolvedValueOnce((async function* () {
    yield { choices: [{ delta: { content: 'Attiva Traduci immagini, poi premi Traduci.' } }] }
  })() as Awaited<ReturnType<typeof streamChatCompletion>>)
  const response = await handleSupportChat(new Request('https://mailcripty.com/api/support-chat', {
    method: 'POST', headers: { origin: 'https://mailcripty.com', 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'Come traduco le immagini?' }], lang: 'it' }),
  }))
  expect(response.status).toBe(200)
  expect(streamChatCompletion).toHaveBeenCalledWith(expect.objectContaining({
    messages: [
      { role: 'system', content: `${SUPPORT_PROMPT}\nLingua interfaccia: it` },
      { role: 'user', content: 'Come traduco le immagini?' },
    ],
  }))
  const result = JSON.parse((await response.text()).trim().split('\n').at(-1)!)
  expect(result.reply).toBe('Attiva Traduci immagini, poi premi Traduci.')
  expect(result.sig).toEqual(expect.any(String))
  expect(result.session).toBe('guest-test')
})

it('keeps unknown callers rejected even with the updated support content', async () => {
  const response = await handleSupportChat(new Request('https://mailcripty.com/api/support-chat', {
    method: 'POST', headers: { origin: 'https://untrusted.example' },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'Ciao' }], lang: 'it' }),
  }))
  expect(response.status).toBe(403)
  expect(streamChatCompletion).not.toHaveBeenCalled()
})

it('includes accurate email migration and SSD archive guidance in the support prompt', () => {
  expect(SUPPORT_PROMPT).toContain('Impostazioni > Importa email da SSD')
  expect(SUPPORT_PROMPT).toContain('MBOX')
  expect(SUPPORT_PROMPT).toContain('EML')
  expect(SUPPORT_PROMPT).toContain('FAT32')
  expect(SUPPORT_PROMPT).toContain('/contatti?topic=migrazione')
  expect(SUPPORT_PROMPT).toContain('Non esistono servizi SMTP/IMAP/POP3 per client esterni')
})