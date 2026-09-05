import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { z } from 'zod'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'

export const GMAIL_CONNECTOR_ID = 'google_mail'
const GATEWAY = 'https://connector-gateway.lovable.dev'

const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.modify',
]

export type GmailStatus = {
  configured: boolean
  connected: boolean
  address: string | null
}

export type GmailListItem = {
  id: string
  threadId: string
  from: string
  to: string
  subject: string
  date: string
  snippet: string
  unread: boolean
}

function clientKey() {
  return process.env['GOOGLE_MAIL_APP_USER_CONNECTOR_CLIENT_API_KEY'] ?? null
}

/** Reads the current user's stored Gmail credential, or throws a friendly error. */
async function requireConnection(userId: string) {
  const { getConnectionForUser } = await import('@/server/appUserConnections.server')
  const conn = await getConnectionForUser(userId, GMAIL_CONNECTOR_ID)
  if (!conn) throw new Error('Gmail non è collegato per questo account.')
  return conn
}

async function gmailFetch(connectionAPIKey: string, path: string, init?: RequestInit) {
  const { callAsAppUser } = await import('@/integrations/lovable/appUserConnector')
  const res = await callAsAppUser({
    gatewayBaseUrl: GATEWAY,
    connectionAPIKey,
    connectorId: GMAIL_CONNECTOR_ID,
    path,
    ...(init ? { init } : {}),
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Gmail ha risposto ${res.status}: ${body.slice(0, 300)}`)
  }
  return res.json() as Promise<any>
}

export const getGmailStatus = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<GmailStatus> => {
    const configured = Boolean(clientKey())
    const { getConnectionForUser } = await import('@/server/appUserConnections.server')
    const conn = configured
      ? await getConnectionForUser((context as any).userId as string, GMAIL_CONNECTOR_ID)
      : null
    return { configured, connected: Boolean(conn), address: conn?.accountLabel ?? null }
  })

export const startGmailConnect = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const apiKey = clientKey()
    if (!apiKey) {
      throw new Error(
        'Il collegamento a Gmail non è ancora configurato: manca l’applicazione Google del progetto.',
      )
    }
    const request = getRequest()
    if (!request) throw new Error('Il collegamento deve partire da una richiesta dell’app.')
    const url = new URL(request.url)
    const sandboxHost =
      url.hostname === 'localhost' ? request.headers.get('x-forwarded-host') : null
    const returnUrl = new URL(
      '/oauth/google-mail/return',
      sandboxHost ? `https://${sandboxHost}` : url.origin,
    ).toString()

    const userId = (context as any).userId as string
    const { getConnectionKeyForUser } = await import('@/server/appUserConnections.server')
    const existing = await getConnectionKeyForUser(userId, GMAIL_CONNECTOR_ID)

    const { authorizeAppUserOAuth } = await import('@/integrations/lovable/appUserConnector')
    const { authorizationUrl } = await authorizeAppUserOAuth({
      gatewayBaseUrl: GATEWAY,
      connectorId: GMAIL_CONNECTOR_ID,
      appUserId: userId,
      clientAPIKey: apiKey,
      returnUrl,
      ...(existing ? { connectionAPIKey: existing } : {}),
      credentialsConfiguration: { scopes: GOOGLE_SCOPES },
    })
    return { authorizationUrl }
  })

export const completeGmailConnect = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ code: z.string().min(1) }).parse(data))
  .handler(async ({ data, context }) => {
    const userId = (context as any).userId as string
    const { exchangeAppUserOAuthCode } = await import('@/integrations/lovable/appUserConnector')
    const { connectionAPIKey, connectorId } = await exchangeAppUserOAuthCode(GATEWAY, data.code)
    if (connectorId !== GMAIL_CONNECTOR_ID) {
      throw new Error('Il collegamento è tornato con un servizio diverso da Gmail.')
    }
    const { saveConnectionKeyForUser, setConnectionLabel } = await import(
      '@/server/appUserConnections.server'
    )
    await saveConnectionKeyForUser(userId, GMAIL_CONNECTOR_ID, connectionAPIKey)

    try {
      const profile = await gmailFetch(connectionAPIKey, '/gmail/v1/users/me/profile')
      if (profile?.emailAddress) {
        await setConnectionLabel(userId, GMAIL_CONNECTOR_ID, String(profile.emailAddress))
      }
    } catch {
      // Il collegamento è valido anche se l'indirizzo non è leggibile subito.
    }
    return { ok: true }
  })

export const disconnectGmail = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = (context as any).userId as string
    const { getConnectionKeyForUser, deleteConnectionForUser } = await import(
      '@/server/appUserConnections.server'
    )
    const key = await getConnectionKeyForUser(userId, GMAIL_CONNECTOR_ID)
    if (key) {
      const { disconnectAppUser } = await import('@/integrations/lovable/appUserConnector')
      try {
        await disconnectAppUser({
          gatewayBaseUrl: GATEWAY,
          connectionAPIKey: key,
          connectorId: GMAIL_CONNECTOR_ID,
        })
      } catch {
        // Anche se il servizio remoto risponde male, rimuoviamo la copia locale.
      }
    }
    await deleteConnectionForUser(userId, GMAIL_CONNECTOR_ID)
    return { ok: true }
  })

function headerValue(headers: any[], name: string): string {
  const h = (headers ?? []).find(
    (x) => String(x?.name ?? '').toLowerCase() === name.toLowerCase(),
  )
  return h?.value ? String(h.value) : ''
}

const listSchema = z.object({
  query: z.string().trim().max(200).optional().nullable(),
  labelId: z.string().trim().max(40).optional().nullable(),
  maxResults: z.number().int().min(1).max(50).optional(),
})

export const listGmailMessages = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => listSchema.parse(data ?? {}))
  .handler(async ({ data, context }): Promise<GmailListItem[]> => {
    const { connectionAPIKey } = await requireConnection((context as any).userId as string)
    const params = new URLSearchParams()
    params.set('maxResults', String(data.maxResults ?? 20))
    params.set('labelIds', data.labelId || 'INBOX')
    if (data.query) params.set('q', data.query)

    const list = await gmailFetch(
      connectionAPIKey,
      `/gmail/v1/users/me/messages?${params.toString()}`,
    )
    const ids: string[] = (list?.messages ?? []).map((m: any) => String(m.id))
    if (ids.length === 0) return []

    const boundary = `mailcripty-${crypto.randomUUID()}`
    const parts = ids
      .map(
        (id) =>
          `--${boundary}\r\nContent-Type: application/http\r\n\r\nGET /gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Subject&metadataHeaders=Date\r\n\r\n`,
      )
      .join('')
    const body = `${parts}--${boundary}--\r\n`

    const { callAsAppUser } = await import('@/integrations/lovable/appUserConnector')
    const res = await callAsAppUser({
      gatewayBaseUrl: GATEWAY,
      connectionAPIKey,
      connectorId: GMAIL_CONNECTOR_ID,
      path: '/batch/gmail/v1',
      init: {
        method: 'POST',
        headers: { 'Content-Type': `multipart/mixed; boundary=${boundary}` },
        body,
      },
    })
    if (!res.ok) {
      const text = await res.text()
      throw new Error(`Gmail ha risposto ${res.status}: ${text.slice(0, 300)}`)
    }

    const contentType = res.headers.get('content-type') ?? ''
    const raw = await res.text()
    const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType)
    const respBoundary = (match?.[1] ?? match?.[2] ?? '').trim()

    const messages: any[] = []
    if (contentType.includes('multipart/') && respBoundary) {
      for (const chunk of raw.split(`--${respBoundary}`)) {
        const jsonStart = chunk.indexOf('{')
        if (jsonStart === -1) continue
        const jsonEnd = chunk.lastIndexOf('}')
        if (jsonEnd <= jsonStart) continue
        try {
          const parsed = JSON.parse(chunk.slice(jsonStart, jsonEnd + 1))
          if (parsed?.error) continue
          if (parsed?.id) messages.push(parsed)
        } catch {
          continue
        }
      }
    }

    const byId = new Map(messages.map((m) => [String(m.id), m]))
    return ids
      .map((id) => byId.get(id))
      .filter(Boolean)
      .map((m: any) => {
        const headers = m.payload?.headers ?? []
        return {
          id: String(m.id),
          threadId: String(m.threadId ?? m.id),
          from: headerValue(headers, 'From'),
          to: headerValue(headers, 'To'),
          subject: headerValue(headers, 'Subject') || '(nessun oggetto)',
          date: headerValue(headers, 'Date'),
          snippet: String(m.snippet ?? ''),
          unread: Array.isArray(m.labelIds) ? m.labelIds.includes('UNREAD') : false,
        }
      })
  })

function decodeBase64Url(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/')
  const bytes = Uint8Array.from(atob(normalized), (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

function extractBody(payload: any): { text: string; html: string } {
  let text = ''
  let html = ''
  const walk = (part: any) => {
    if (!part) return
    const mime = String(part.mimeType ?? '')
    const dataStr = part.body?.data
    if (dataStr) {
      try {
        const decoded = decodeBase64Url(String(dataStr))
        if (mime === 'text/plain' && !text) text = decoded
        else if (mime === 'text/html' && !html) html = decoded
      } catch {
        // parte non leggibile, la saltiamo
      }
    }
    for (const child of part.parts ?? []) walk(child)
  }
  walk(payload)
  return { text, html }
}

export const getGmailMessage = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ id: z.string().min(1).max(120) }).parse(data))
  .handler(async ({ data, context }) => {
    const { connectionAPIKey } = await requireConnection((context as any).userId as string)
    const msg = await gmailFetch(
      connectionAPIKey,
      `/gmail/v1/users/me/messages/${encodeURIComponent(data.id)}?format=full`,
    )
    const headers = msg.payload?.headers ?? []
    const { text, html } = extractBody(msg.payload)
    return {
      id: String(msg.id),
      threadId: String(msg.threadId ?? msg.id),
      from: headerValue(headers, 'From'),
      to: headerValue(headers, 'To'),
      subject: headerValue(headers, 'Subject') || '(nessun oggetto)',
      date: headerValue(headers, 'Date'),
      text: text || String(msg.snippet ?? ''),
      html,
    }
  })

export const modifyGmailMessage = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        id: z.string().min(1).max(120),
        action: z.enum(['read', 'unread', 'trash']),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { connectionAPIKey } = await requireConnection((context as any).userId as string)
    if (data.action === 'trash') {
      await gmailFetch(
        connectionAPIKey,
        `/gmail/v1/users/me/messages/${encodeURIComponent(data.id)}/trash`,
        { method: 'POST' },
      )
      return { ok: true }
    }
    await gmailFetch(
      connectionAPIKey,
      `/gmail/v1/users/me/messages/${encodeURIComponent(data.id)}/modify`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          data.action === 'read'
            ? { removeLabelIds: ['UNREAD'] }
            : { addLabelIds: ['UNREAD'] },
        ),
      },
    )
    return { ok: true }
  })

const b64 = (s: string) =>
  btoa(Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join(''))
const mimeHeader = (v: string) => (/^[\x00-\x7F]*$/.test(v) ? v : `=?UTF-8?B?${b64(v)}?=`)

const sendSchema = z.object({
  to: z.string().trim().min(3).max(255),
  subject: z.string().trim().max(200),
  body: z.string().max(50000),
  threadId: z.string().max(120).optional().nullable(),
})

export const sendGmailMessage = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => sendSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { connectionAPIKey } = await requireConnection((context as any).userId as string)
    const raw = b64(
      [
        `To: ${data.to}`,
        `Subject: ${mimeHeader(data.subject)}`,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset="UTF-8"',
        '',
        data.body,
      ].join('\r\n'),
    )
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')

    const payload: Record<string, unknown> = { raw }
    if (data.threadId) payload['threadId'] = data.threadId

    await gmailFetch(connectionAPIKey, '/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    return { ok: true }
  })
