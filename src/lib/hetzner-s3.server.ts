import { createHash, createHmac } from 'node:crypto'

type S3Method = 'PUT' | 'GET' | 'DELETE' | 'POST' | 'HEAD'
type S3Query = Record<string, string | number | undefined>
type S3Options = {
  query?: S3Query
  range?: string
  contentMd5?: string
  contentType?: string
  bucketOperation?: boolean
}

type S3Config = {
  host: string
  region: string
  access: string
  secret: string
}

const encode = (value: string): string =>
  encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)

function config(): S3Config {
  const endpoint = process.env['HETZNER_S3_ENDPOINT']
  const bucket = process.env['HETZNER_S3_BUCKET']
  const access = process.env['HETZNER_S3_ACCESS_KEY']
  const secret = process.env['HETZNER_S3_SECRET_KEY']
  const region = process.env['HETZNER_S3_REGION']
  if (!endpoint || !bucket || !access || !secret || !region) throw new Error('Archiviazione non configurata')
  const base = new URL(endpoint.startsWith('https://') ? endpoint : `https://${endpoint}`)
  if (base.protocol !== 'https:' || !/^(fsn1|nbg1|hel1)\.your-objectstorage\.com$/.test(base.hostname)) throw new Error('Endpoint non valido')
  if (!/^[a-z0-9-]+$/.test(bucket)) throw new Error('Percorso non valido')
  return { host: `${bucket}.${base.hostname}`, region, access, secret }
}

function objectUri(key: string, bucketOperation = false): string {
  if (bucketOperation && key === '') return '/'
  if (!/^(?:exp-(?:7|15|30)d\/)?[0-9a-f-]{36}\/[0-9a-f-]{36}$/i.test(key)) throw new Error('Percorso non valido')
  return `/${key.split('/').map(encode).join('/')}`
}

function canonicalQuery(query: S3Query = {}): string {
  return Object.entries(query)
    .filter((entry): entry is [string, string | number] => entry[1] !== undefined)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${encode(key)}=${encode(String(value))}`)
    .join('&')
}

function signingKey(secret: string, day: string, region: string): Buffer {
  const sign = (key: string | Buffer, value: string) => createHmac('sha256', key).update(value).digest()
  return sign(sign(sign(sign(`AWS4${secret}`, day), region), 's3'), 'aws4_request')
}

function timestamps(): { date: string; day: string } {
  const date = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '')
  return { date, day: date.slice(0, 8) }
}

/** SigV4 uses only fetch and crypto, compatible with the deployed Worker. */
export async function s3Request(
  method: S3Method,
  key: string,
  body?: Uint8Array | string,
  options: S3Options = {},
): Promise<Response> {
  const cfg = config()
  const uri = objectUri(key, options.bucketOperation === true)
  const { date, day } = timestamps()
  const bytes = typeof body === 'string' ? new TextEncoder().encode(body) : body
  const hash = createHash('sha256').update(bytes ?? new Uint8Array()).digest('hex')
  const query = canonicalQuery(options.query)
  const extraHeaders: Record<string, string> = {}
  if (options.range) extraHeaders['range'] = options.range
  if (options.contentType) extraHeaders['content-type'] = options.contentType
  if (options.contentMd5) extraHeaders['content-md5'] = options.contentMd5
  const headerNames = ['host', 'x-amz-content-sha256', 'x-amz-date', ...Object.keys(extraHeaders)].sort()
  const canonicalHeaders = [
    `host:${cfg.host}`,
    `x-amz-content-sha256:${hash}`,
    `x-amz-date:${date}`,
    ...Object.entries(extraHeaders).map(([name, value]) => `${name}:${value}`),
  ].sort().map((line) => `${line}\n`).join('')
  const signedHeaders = headerNames.join(';')
  const canonical = `${method}\n${uri}\n${query}\n${canonicalHeaders}\n${signedHeaders}\n${hash}`
  const scope = `${day}/${cfg.region}/s3/aws4_request`
  const signature = createHmac('sha256', signingKey(cfg.secret, day, cfg.region))
    .update(`AWS4-HMAC-SHA256\n${date}\n${scope}\n${createHash('sha256').update(canonical).digest('hex')}`)
    .digest('hex')
  const response = await fetch(`https://${cfg.host}${uri}${query ? `?${query}` : ''}`, {
    method,
    headers: {
      'x-amz-date': date,
      'x-amz-content-sha256': hash,
      Authorization: `AWS4-HMAC-SHA256 Credential=${cfg.access}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
      ...extraHeaders,
    },
    ...(bytes ? { body: new Blob([new Uint8Array(bytes).buffer as ArrayBuffer]) } : {}),
    signal: AbortSignal.timeout(60000),
    redirect: 'error',
  })
  if (method === 'DELETE' && response.status === 404) { await response.body?.cancel(); return response }
  if (!response.ok) { await response.body?.cancel(); throw new Error('Archiviazione temporaneamente non disponibile') }
  return response
}

/** URL temporaneo per caricare una parte o scaricare un oggetto: nessuna credenziale nel browser. */
export function s3PresignedUrl(
  method: 'PUT' | 'GET',
  key: string,
  options: { query?: S3Query; expiresSeconds?: number; contentLength?: number } = {},
): string {
  const cfg = config()
  const uri = objectUri(key)
  const { date, day } = timestamps()
  const scope = `${day}/${cfg.region}/s3/aws4_request`
  if (options.contentLength !== undefined && (!Number.isSafeInteger(options.contentLength) || options.contentLength < 1)) throw new Error('Dimensione non valida')
  const signedHeaders = options.contentLength === undefined ? 'host' : 'content-length;host'
  const canonicalHeaders = options.contentLength === undefined ? `host:${cfg.host}\n` : `content-length:${options.contentLength}\nhost:${cfg.host}\n`
  const query: S3Query = {
    ...options.query,
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${cfg.access}/${scope}`,
    'X-Amz-Date': date,
    'X-Amz-Expires': String(options.expiresSeconds ?? 900),
    'X-Amz-SignedHeaders': signedHeaders,
  }
  const canonicalQueryString = canonicalQuery(query)
  const canonical = `${method}\n${uri}\n${canonicalQueryString}\n${canonicalHeaders}\n${signedHeaders}\nUNSIGNED-PAYLOAD`
  const signature = createHmac('sha256', signingKey(cfg.secret, day, cfg.region))
    .update(`AWS4-HMAC-SHA256\n${date}\n${scope}\n${createHash('sha256').update(canonical).digest('hex')}`)
    .digest('hex')
  return `https://${cfg.host}${uri}?${canonicalQueryString}&X-Amz-Signature=${signature}`
}
