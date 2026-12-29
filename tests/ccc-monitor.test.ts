import { afterEach, describe, expect, it, vi } from 'vitest'
import { CCC_SCHEDULE, parseCccFeed } from '../src/lib/ccc-feed'
import { checkCccNews } from '../src/lib/ccc-monitor.server'

const db = vi.hoisted(() => ({ from: vi.fn() }))
vi.mock('../src/integrations/supabase/client.server', () => ({ supabaseAdmin: db }))
const item = (url = 'https://www.ccc.de/updates/2026/test') => `<item><title>Privacy &amp; sicurezza</title><link>${url}</link><description><![CDATA[<p>Nuova notizia</p>]]></description><dc:date>2026-12-29T10:00:00Z</dc:date></item>`
const feed = (items = item()) => `<rdf:RDF>${items}</rdf:RDF>`
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); db.from.mockReset() })

function setup(initialized: string | null, inserted: number) {
  const upsert = vi.fn((_rows: unknown, _options: unknown) => ({ select: vi.fn().mockResolvedValue({ data: Array.from({ length: inserted }, () => ({ url: 'test' })), error: null }) }))
  const update = vi.fn((_values: unknown) => ({ eq: vi.fn().mockResolvedValue({ error: null }) }))
  db.from.mockImplementation((table: string) => table === 'ccc_news' ? { upsert } : { select: () => ({ eq: () => ({ single: async () => ({ data: { initialized_at: initialized }, error: null }) }) }), update })
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(feed())))
  return { upsert, update }
}

describe('Monitoraggio CCC', () => {
  it('controlla il giovedì mattina senza risvegliare il database prima della finestra giornaliera', () => expect(CCC_SCHEDULE).toBe('15 8 * * 4'))
  it('legge titoli, testo senza HTML, data e deduplica per collegamento', () => {
    expect(parseCccFeed(feed(item() + item()))).toEqual([{ url: 'https://www.ccc.de/updates/2026/test', title: 'Privacy & sicurezza', description: 'Nuova notizia', published_at: '2026-12-29T10:00:00.000Z' }])
  })
  it.each(['https://evil.test/updates/2026/test', 'javascript:alert(1)', 'https://www.ccc.de.evil.test/updates/test', 'https://user@www.ccc.de/updates/test'])('rifiuta link non ufficiali %s', url => expect(() => parseCccFeed(feed(item(url)))).toThrow())
  it('rifiuta feed vuoti, entità XML e dimensioni eccessive', () => {
    for (const xml of [feed(''), '<!DOCTYPE x>' + feed(), 'x'.repeat(512001)]) expect(() => parseCccFeed(xml)).toThrow()
  })
  it('il primo controllo registra le notizie presenti ma non le presenta come nuove', async () => {
    const { upsert } = setup(null, 1)
    expect(await checkCccNews()).toMatchObject({ ok: true, newCount: 0, baseline: true })
    expect(upsert.mock.calls[0]?.[0]).toMatchObject([{ is_new: false }])
  })
  it('le notizie successive sono nuove e non sovrascrivono quelle già viste', async () => {
    const { upsert } = setup('2026-12-29', 1)
    expect(await checkCccNews()).toMatchObject({ newCount: 1, baseline: false })
    expect(upsert).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({ is_new: true })]), { onConflict: 'url', ignoreDuplicates: true })
  })
  it('un controllo senza novità non crea un riepilogo duplicato', async () => {
    setup('2026-12-29', 0)
    expect(await checkCccNews()).toMatchObject({ newCount: 0 })
  })
  it('un errore conserva il precedente controllo riuscito e registra un avviso', async () => {
    const { update } = setup('2026-12-29', 0)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 503 })))
    await expect(checkCccNews()).rejects.toThrow('Controllo CCC non riuscito')
    expect(update).toHaveBeenCalledWith({ last_error: expect.any(String) })
  })
})
