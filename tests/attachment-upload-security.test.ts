import { beforeEach, expect, it, vi } from 'vitest'
const uid = '11111111-1111-4111-8111-111111111111'
const recipient = '22222222-2222-4222-8222-222222222222'
const state = vi.hoisted(() => ({ purged: false, sender: '11111111-1111-4111-8111-111111111111', writes: 0 }))
vi.mock('@tanstack/react-start', () => ({ createServerFn: () => {
  let parse = (value: unknown) => value
  const builder = { middleware: () => builder, inputValidator: (validator: typeof parse) => { parse = validator; return builder }, handler: (handler: (arg: unknown) => unknown) => ({ data }: { data: unknown }) => handler({ data: parse(data), context: { userId: uid } }) }
  return builder
} }))
vi.mock('../src/lib/active-account-middleware', () => ({ requireActiveAccount: {} }))
vi.mock('../src/integrations/supabase/client.server', () => ({ supabaseAdmin: {
  from: (table: string) => {
    const chain = {
      select: () => chain, eq: () => chain,
      single: async () => ({ error: null, data: { sender_id: state.sender, recipient_id: recipient, status: 'sent', sender_purged_at: state.purged ? '2026-12-29' : null, thread_id: null } }),
      insert: async () => ({ error: null }),
      then: (resolve: (value: unknown) => unknown) => Promise.resolve({ count: 0, error: null }).then(resolve),
    }
    return chain
  },
} }))
vi.mock('../src/lib/hetzner-s3.server', () => ({ s3Request: async () => { state.writes++; return new Response(null, { status: 200 }) } }))
import { uploadS3Attachment } from '../src/lib/attachments.functions'
function call() {
  const data = new FormData()
  data.set('file', new Blob([new Uint8Array(20)]))
  data.set('metadata', JSON.stringify({ messageId: '33333333-3333-4333-8333-333333333333', recipientId: recipient, filename: 'test.txt', mime: 'text/plain', iv: 'x', keyForSender: 'x', keyForRecipient: 'x' }))
  return (uploadS3Attachment as unknown as (input: { data: FormData }) => Promise<unknown>)({ data })
}
beforeEach(() => { state.purged = false; state.sender = uid; state.writes = 0 })
it('non carica nuovi file dopo la cancellazione definitiva della propria copia', async () => {
  state.purged = true
  await expect(call()).rejects.toThrow('Messaggio non autorizzato')
  expect(state.writes).toBe(0)
})
it('non carica file sul messaggio di un altro mittente', async () => {
  state.sender = recipient
  await expect(call()).rejects.toThrow('Messaggio non autorizzato')
  expect(state.writes).toBe(0)
})
it('mantiene il caricamento su un messaggio autorizzato', async () => {
  await expect(call()).resolves.toEqual({ error: null })
  expect(state.writes).toBe(1)
})