import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
// @ts-expect-error Worker in JavaScript puro, senza dichiarazioni di tipo.
import worker from '../workers/cloudflare-inbound-email.js'

const fetchMock = vi.fn()
function message() {
  const raw = new TextEncoder().encode('From: a@example.test\r\nMessage-ID: <id-1@example.test>\r\nSubject: Prova\r\n\r\nCiao\r\n')
  return {
    to: 'user@mailcripty.com',
    from: 'a@example.test',
    headers: new Headers({ subject: 'Prova', 'message-id': '<id-1@example.test>' }),
    raw: new ReadableStream({ start(controller) { controller.enqueue(raw); controller.close() } }),
    setReject: vi.fn(),
  }
}
async function run(msg: ReturnType<typeof message>) {
  const done = worker.email(msg, { INBOUND_EMAIL_SECRET: 's' })
  await vi.runAllTimersAsync()
  await done
}

beforeEach(() => {
  vi.useFakeTimers()
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('Worker Cloudflare: ritentativi di consegna', () => {
  it('riprova dopo un 503 e non rifiuta l’email se poi riesce', async () => {
    fetchMock.mockResolvedValueOnce(new Response('x', { status: 503 })).mockResolvedValueOnce(Response.json({ ok: true }))
    const msg = message()
    await run(msg)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(msg.setReject).not.toHaveBeenCalled()
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1].body).messageId).toBe('<id-1@example.test>')
  })
  it('riprova dopo un errore di rete', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('network')).mockResolvedValueOnce(Response.json({ ok: true }))
    const msg = message()
    await run(msg)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(msg.setReject).not.toHaveBeenCalled()
  })
  it('rifiuta soltanto dopo tre tentativi falliti', async () => {
    fetchMock.mockImplementation(async () => new Response('x', { status: 503 }))
    const msg = message()
    await run(msg)
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(msg.setReject).toHaveBeenCalledWith('Consegna non riuscita (503)')
  })
  it('destinatario inesistente: rifiuto immediato, senza ritentativi', async () => {
    fetchMock.mockResolvedValue(new Response('x', { status: 404 }))
    const msg = message()
    await run(msg)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(msg.setReject).toHaveBeenCalledWith('Consegna non riuscita (404)')
  })
  it('casella non disponibile: rifiuto immediato con motivo chiaro', async () => {
    fetchMock.mockResolvedValue(new Response('x', { status: 507 }))
    const msg = message()
    await run(msg)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(msg.setReject).toHaveBeenCalledWith('Casella del destinatario non disponibile (507)')
  })
  it('allegati oltre i limiti (413): rifiuto definitivo, senza ritentativi', async () => {
    fetchMock.mockResolvedValue(new Response('x', { status: 413 }))
    const msg = message()
    await run(msg)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(msg.setReject).toHaveBeenCalledWith(expect.stringContaining('(413)'))
  })
  it('messaggio non leggibile: rifiutato, senza inviare un contenuto vuoto', async () => {
    const msg = message()
    msg.raw = new ReadableStream({ start(controller) { controller.error(new Error('stream interrotto')) } })
    await run(msg)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(msg.setReject).toHaveBeenCalledWith('Messaggio non leggibile')
  })
  it('messaggio vuoto: rifiutato, senza inviare nulla', async () => {
    const msg = message()
    msg.raw = new ReadableStream({ start(controller) { controller.close() } })
    await run(msg)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(msg.setReject).toHaveBeenCalledWith('Messaggio non leggibile')
  })
  it('la consegna porta sempre il MIME completo', async () => {
    fetchMock.mockResolvedValue(Response.json({ ok: true }))
    const msg = message()
    await run(msg)
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1].body).rawMime.length).toBeGreaterThan(0)
  })
})
