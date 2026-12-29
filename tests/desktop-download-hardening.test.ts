import { beforeEach, expect, it, vi } from 'vitest'
const s = vi.hoisted(() => ({ ttl: 0, signed: 0, published: true }))
vi.mock('@tanstack/react-router', () => ({ createFileRoute: () => (r: unknown) => r }))
vi.mock('../src/integrations/supabase/client.server', () => ({ supabaseAdmin: {
  from: (table: string) => {
    let filtered = false
    const pkg = { platform: 'win32', object_path: '1.0.3/pkg.zip', size_bytes: 123, sha256: 'hash', signature: 'sig' }
    const visible = () => s.published || !filtered
    const c = {
      select: () => c, order: () => c, limit: () => c,
      eq: (field: string, value: unknown) => { if (field.endsWith('is_published') && value === true) filtered = true; return c },
      maybeSingle: async () => ({ data: visible() ? { version: '1.0.3', notes: '', desktop_packages: [pkg] } : null }),
      then: (resolve: (v: unknown) => unknown) => Promise.resolve({ data: table === 'desktop_packages' && visible() ? [pkg] : [], error: null }).then(resolve),
    }
    return c
  },
  storage: { from: () => ({ createSignedUrl: async (_p: string, ttl: number) => { s.ttl = ttl; s.signed++; return { data: { signedUrl: 'https://example.invalid/signed' } } } }) },
} }))
import { Route as Version } from '../src/routes/api/public/desktop-version'
import { Route as Download } from '../src/routes/api/public/desktop-download.$platform.$file'
type R = { server: { handlers: { GET: (a?: unknown) => Promise<Response> } } }
const download = (file = 'pkg.zip') => (Download as unknown as R).server.handlers.GET({ params: { platform: 'win32', file } })
beforeEach(() => { s.ttl = 0; s.signed = 0; s.published = true })

it('il manifest non contiene link firmati ma il controllo di pubblicazione', async () => {
  const r = await (Version as unknown as R).server.handlers.GET()
  expect((await r.json()).packages.win32.url).toMatch(/\/api\/public\/desktop-download\/win32\/pkg\.zip$/)
  expect(s.signed).toBe(0)
})
it('una versione pubblicata si scarica con un link di un minuto', async () => {
  const r = await download()
  expect(r.status).toBe(302)
  expect(s.ttl).toBe(60)
})
it('una versione ritirata non si scarica più', async () => {
  s.published = false
  expect((await download()).status).toBe(404)
  expect(s.signed).toBe(0)
})
it('un file sconosciuto non si scarica', async () => { expect((await download('altro.zip')).status).toBe(404) })
