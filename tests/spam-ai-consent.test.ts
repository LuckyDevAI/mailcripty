import { beforeEach, expect, it, vi } from 'vitest'

const s = vi.hoisted(() => ({
  consented: [] as string[],
  shared: [] as string[],
  settingsError: false,
}))
vi.mock('../src/integrations/supabase/client.server', () => ({
  supabaseAdmin: {
    rpc: async (name: string) => ({ data: name === 'claim_spam_feedback_learning' ? true : [], error: null }),
    from: (table: string) => {
      const result = () => {
        if (table === 'user_settings')
          return s.settingsError
            ? { data: null, error: new Error('down') }
            : { data: s.consented.map((user_id) => ({ user_id })), error: null }
        if (table === 'shared_alias_assignments')
          return {
            data: s.shared.map((manager_id) => ({
              manager_id,
              user_aliases: { id: 'a', address: 'team@mailcripty.com', user_id: 'owner', is_active: true },
            })),
            error: null,
          }
        return { data: [], error: null }
      }
      const c: Record<string, unknown> = {}
      for (const m of ['select', 'eq', 'in', 'not', 'ilike', 'limit', 'insert', 'update']) c[m] = () => c
      c['maybeSingle'] = async () => ({
        data:
          table === 'messages'
            ? {
                plain_subject: 'Offerta',
                plain_body: 'Testo riservato abbastanza lungo da analizzare',
                recipient_id: 'owner',
                recipient_email: 'team@mailcripty.com',
              }
            : null,
      })
      c['then'] = (ok: (v: unknown) => unknown) => Promise.resolve(result()).then(ok)
      return c
    },
  },
}))
import { classifyIncoming } from '../src/lib/spam.server'
import { applyFeedback } from '../src/lib/spam-feedback.server'

const ai = vi.fn(async (url: string) =>
  Response.json(
    url.endsWith('/embeddings')
      ? { data: [{ embedding: [0.1] }] }
      : { choices: [{ message: { content: '{"score":10,"category":"legittimo","reason":""}' } }] },
  ),
)
beforeEach(() => {
  s.consented = []
  s.shared = []
  s.settingsError = false
  ai.mockClear()
  vi.stubGlobal('fetch', ai)
  vi.stubEnv('LOVABLE_API_KEY', 'test')
})
const receive = () =>
  classifyIncoming({
    userId: 'owner',
    recipient: 'team@mailcripty.com',
    sender: 'x@example.com',
    subject: 'Ciao',
    body: 'Testo riservato del messaggio',
  })
const report = () =>
  applyFeedback({ feedbackId: 'f', messageId: 'm', senderEmail: 'x@example.com', verdict: 'spam' })

it('senza consenso nessun testo esce, né in arrivo né segnalando spam', async () => {
  await receive()
  await report()
  expect(ai).not.toHaveBeenCalled()
})
it('con il consenso il controllo AI viene usato', async () => {
  s.consented = ['owner']
  await receive()
  expect(ai).toHaveBeenCalledTimes(2)
  await report()
  expect(ai).toHaveBeenCalledTimes(3)
})
it('in un alias condiviso serve il consenso di tutti', async () => {
  s.shared = ['manager']
  s.consented = ['owner']
  await receive()
  await report()
  expect(ai).not.toHaveBeenCalled()
  s.consented = ['owner', 'manager']
  await receive()
  expect(ai).toHaveBeenCalled()
})
it('se il consenso non è verificabile vale come rifiuto', async () => {
  s.consented = ['owner']
  s.settingsError = true
  await receive()
  expect(ai).not.toHaveBeenCalled()
})
