import { createHash, createHmac } from 'node:crypto'

/** SigV4 uses only fetch and crypto, compatible with the deployed Worker. */
export async function s3Request(method: 'PUT' | 'GET' | 'DELETE', key: string, bytes?: Uint8Array): Promise<Response> {
  const endpoint = process.env['HETZNER_S3_ENDPOINT']
  const bucket = process.env['HETZNER_S3_BUCKET']
  const access = process.env['HETZNER_S3_ACCESS_KEY']
  const secret = process.env['HETZNER_S3_SECRET_KEY']
  const region = process.env['HETZNER_S3_REGION']
  if (!endpoint || !bucket || !access || !secret || !region) throw new Error('Archiviazione non configurata')
  const base = new URL(endpoint.startsWith('https://') ? endpoint : `https://${endpoint}`)
  if (base.protocol !== 'https:' || !/^(fsn1|nbg1|hel1)\.your-objectstorage\.com$/.test(base.hostname)) throw new Error('Endpoint non valido')
  if (!/^[a-z0-9-]+$/.test(bucket) || !/^[0-9a-f-]{36}\/[0-9a-f-]{36}$/i.test(key)) throw new Error('Percorso non valido')
  const host = `${bucket}.${base.hostname}`
  const uri = `/${key}`
  const date = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '')
  const day = date.slice(0, 8)
  const hash = createHash('sha256').update(bytes ?? new Uint8Array()).digest('hex')
  const names = 'host;x-amz-content-sha256;x-amz-date'
  const canonical = `${method}\n${uri}\n\nhost:${host}\nx-amz-content-sha256:${hash}\nx-amz-date:${date}\n\n${names}\n${hash}`
  const scope = `${day}/${region}/s3/aws4_request`
  const sign = (key: string | Uint8Array, value: string) => createHmac('sha256', key).update(value).digest()
  const signing = sign(sign(sign(sign(`AWS4${secret}`, day), region), 's3'), 'aws4_request')
  const signature = createHmac('sha256', signing).update(`AWS4-HMAC-SHA256\n${date}\n${scope}\n${createHash('sha256').update(canonical).digest('hex')}`).digest('hex')
  const response = await fetch(`https://${host}${uri}`, {
    method, headers: { 'x-amz-date': date, 'x-amz-content-sha256': hash, Authorization: `AWS4-HMAC-SHA256 Credential=${access}/${scope}, SignedHeaders=${names}, Signature=${signature}`, 'content-type': 'application/octet-stream' },
    ...(bytes ? { body: new Blob([new Uint8Array(bytes).buffer]) } : {}), signal: AbortSignal.timeout(60000), redirect: 'error',
  })
  if (!response.ok) { await response.body?.cancel(); throw new Error('Archiviazione temporaneamente non disponibile') }
  return response
}
