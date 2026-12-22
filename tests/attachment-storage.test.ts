import { describe, expect, it, vi, afterEach } from 'vitest'
import { attachmentObjectKey, canReadAttachment } from '../src/lib/attachment-storage'
import { s3Request } from '../src/lib/hetzner-s3.server'

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })
describe('attachment storage', () => {
  it('keeps historical Cloud references and resolves new objects', () => {
    expect(attachmentObjectKey('old/file')).toBeNull()
    const key = '11111111-1111-1111-1111-111111111111/22222222-2222-2222-2222-222222222222'
    expect(attachmentObjectKey(`hetzner:${key}`)).toBe(key)
    expect(() => attachmentObjectKey('hetzner:../../other')).toThrow()
  })
  it('allows only owner or recipient to read', () => {
    const row = { owner_id: 'owner', recipient_id: 'recipient' }
    expect(canReadAttachment(row, 'owner')).toBe(true)
    expect(canReadAttachment(row, 'recipient')).toBe(true)
    expect(canReadAttachment(row, 'stranger')).toBe(false)
    expect(canReadAttachment({ ...row, recipient_id: null }, 'recipient')).toBe(false)
  })
  it('uploads bytes without sending credentials in the body or permitting redirects', async () => {
    vi.stubEnv('HETZNER_S3_ENDPOINT', 'https://fsn1.your-objectstorage.com')
    vi.stubEnv('HETZNER_S3_BUCKET', 'mailcripty-vault')
    vi.stubEnv('HETZNER_S3_REGION', 'fsn1')
    vi.stubEnv('HETZNER_S3_ACCESS_KEY', 'synthetic-test-id')
    vi.stubEnv('HETZNER_S3_SECRET_KEY', 'synthetic-test-key')
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 200 }))
    vi.stubGlobal('fetch', fetcher)
    await s3Request('PUT', '11111111-1111-1111-1111-111111111111/22222222-2222-2222-2222-222222222222', new Uint8Array([1,2,3]))
    const options = fetcher.mock.calls[0]?.[1]
    expect(options.redirect).toBe('error')
    expect(new Uint8Array(await options.body.arrayBuffer())).toEqual(new Uint8Array([1,2,3]))
    await expect(s3Request('GET', '../other')).rejects.toThrow()
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
})
