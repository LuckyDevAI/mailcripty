import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, Loader2, Mail, RefreshCw, Search, Send, Trash2, Unlink } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  completeGmailConnect,
  disconnectGmail,
  getGmailMessage,
  getGmailStatus,
  listGmailMessages,
  modifyGmailMessage,
  sendGmailMessage,
  startGmailConnect,
  type GmailListItem,
  type GmailStatus,
} from '@/lib/gmail.functions'

type OpenMessage = {
  id: string
  threadId: string
  from: string
  to: string
  subject: string
  date: string
  text: string
  html: string
}

function waitForOAuthCompletion(popup: Window) {
  return new Promise<string | null>((resolve, reject) => {
    let poll: number | undefined
    const cleanup = () => {
      window.removeEventListener('message', onMessage)
      if (poll !== undefined) window.clearInterval(poll)
    }
    const onMessage = (event: MessageEvent) => {
      const type = (event.data as any)?.type
      if (
        event.origin !== window.location.origin ||
        event.source !== popup ||
        (event.data as any)?.connectorId !== 'google_mail' ||
        (type !== 'appUserConnectorOAuthComplete' && type !== 'appUserConnectorOAuthFailed')
      )
        return
      cleanup()
      if (type === 'appUserConnectorOAuthComplete') {
        resolve(typeof (event.data as any)?.code === 'string' ? (event.data as any).code : null)
        return
      }
      popup.close()
      reject(new Error('Collegamento a Google non riuscito.'))
    }
    window.addEventListener('message', onMessage)
    poll = window.setInterval(() => {
      if (!popup.closed) return
      cleanup()
      reject(new Error('Finestra chiusa prima di completare il collegamento.'))
    }, 500)
  })
}

function senderName(raw: string) {
  const m = /^\s*"?([^"<]*)"?\s*<([^>]+)>\s*$/.exec(raw)
  const name = (m?.[1] ?? '').trim()
  return name || m?.[2] || raw || '—'
}

export function GmailPanel() {
  const [status, setStatus] = useState<GmailStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [connecting, setConnecting] = useState(false)
  const [messages, setMessages] = useState<GmailListItem[]>([])
  const [listLoading, setListLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<OpenMessage | null>(null)
  const [composeTo, setComposeTo] = useState('')
  const [composeSubject, setComposeSubject] = useState('')
  const [composeBody, setComposeBody] = useState('')
  const [sending, setSending] = useState(false)

  const refreshStatus = useCallback(async () => {
    try {
      const s = await getGmailStatus()
      setStatus(s)
      return s
    } catch (e) {
      setStatus({ configured: false, connected: false, address: null })
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const loadMessages = useCallback(async (q?: string) => {
    setListLoading(true)
    try {
      const items = await listGmailMessages({
        data: { query: q?.trim() || null, labelId: 'INBOX', maxResults: 20 },
      })
      setMessages(items)
    } catch (e) {
      toast.error('Non riesco a leggere la posta Gmail', {
        description: e instanceof Error ? e.message : 'Riprova tra poco.',
      })
    } finally {
      setListLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshStatus().then((s) => {
      if (s?.connected) void loadMessages()
    })
  }, [refreshStatus, loadMessages])

  const connect = async () => {
    setConnecting(true)
    const popup = window.open('', 'mailcripty-gmail-oauth', 'width=600,height=720')
    if (!popup) {
      setConnecting(false)
      toast.error('Finestra bloccata', { description: 'Consenti le finestre pop-up e riprova.' })
      return
    }
    try {
      const { authorizationUrl } = await startGmailConnect()
      const completion = waitForOAuthCompletion(popup)
      popup.location.href = authorizationUrl
      const code = await completion
      if (code) await completeGmailConnect({ data: { code } })
      toast.success('Account Gmail collegato')
      const s = await refreshStatus()
      if (s?.connected) void loadMessages()
    } catch (e) {
      popup.close()
      toast.error('Collegamento non riuscito', {
        description: e instanceof Error ? e.message : 'Riprova tra poco.',
      })
    } finally {
      setConnecting(false)
    }
  }

  const unlink = async () => {
    if (!window.confirm('Scollegare l’account Gmail da MailCripty?')) return
    try {
      await disconnectGmail()
      setMessages([])
      setOpen(null)
      await refreshStatus()
      toast.success('Account Gmail scollegato')
    } catch (e) {
      toast.error('Non riesco a scollegare', {
        description: e instanceof Error ? e.message : 'Riprova tra poco.',
      })
    }
  }

  const openMessage = async (item: GmailListItem) => {
    try {
      const full = await getGmailMessage({ data: { id: item.id } })
      setOpen(full as OpenMessage)
      if (item.unread) {
        await modifyGmailMessage({ data: { id: item.id, action: 'read' } })
        setMessages((prev) => prev.map((m) => (m.id === item.id ? { ...m, unread: false } : m)))
      }
    } catch (e) {
      toast.error('Non riesco ad aprire il messaggio', {
        description: e instanceof Error ? e.message : 'Riprova tra poco.',
      })
    }
  }

  const trash = async (id: string) => {
    try {
      await modifyGmailMessage({ data: { id, action: 'trash' } })
      setMessages((prev) => prev.filter((m) => m.id !== id))
      if (open?.id === id) setOpen(null)
      toast.success('Messaggio spostato nel cestino di Gmail')
    } catch (e) {
      toast.error('Non riesco a cestinare', {
        description: e instanceof Error ? e.message : 'Riprova tra poco.',
      })
    }
  }

  const send = async () => {
    if (!composeTo.trim() || !composeBody.trim()) {
      toast.error('Servono destinatario e testo')
      return
    }
    setSending(true)
    try {
      await sendGmailMessage({
        data: {
          to: composeTo.trim(),
          subject: composeSubject.trim(),
          body: composeBody,
          threadId: null,
        },
      })
      toast.success('Email inviata da Gmail')
      setComposeTo('')
      setComposeSubject('')
      setComposeBody('')
    } catch (e) {
      toast.error('Invio non riuscito', {
        description: e instanceof Error ? e.message : 'Riprova tra poco.',
      })
    } finally {
      setSending(false)
    }
  }

  const notice = (
    <div className="flex items-start gap-2 rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-xs text-foreground">
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
      <p>
        <strong>Non cifrata end-to-end.</strong> La posta Gmail resta sui server di Google, che può
        leggerla: non ha la protezione dei messaggi MailCripty. Le due caselle restano separate e
        nulla di Gmail viene copiato nella cassaforte cifrata.
      </p>
    </div>
  )

  if (loading) {
    return (
      <p className="mt-6 inline-flex items-center gap-2 font-mono text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Controllo il collegamento a Gmail…
      </p>
    )
  }

  if (!status?.configured) {
    return (
      <div className="mt-6 space-y-4">
        {notice}
        <div className="panel p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold">
            <Mail className="size-4 text-primary" /> Gmail
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Il collegamento a Gmail non è ancora disponibile: l’applicazione Google di MailCripty
            deve essere configurata dall’amministratore. Appena è pronta, qui comparirà il pulsante
            per collegare il tuo account.
          </p>
        </div>
      </div>
    )
  }

  if (!status.connected) {
    return (
      <div className="mt-6 space-y-4">
        {notice}
        <div className="panel p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold">
            <Mail className="size-4 text-primary" /> Collega il tuo account Gmail
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Leggi e scrivi la posta del tuo indirizzo Google senza uscire da MailCripty. Puoi
            scollegarlo quando vuoi.
          </p>
          <Button className="mt-4" disabled={connecting} onClick={() => void connect()}>
            {connecting && <Loader2 className="size-4 animate-spin" />} Collega Gmail
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mt-6 space-y-4">
      {notice}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs text-muted-foreground">
          Collegato: <span className="text-foreground">{status.address ?? 'account Google'}</span>
        </p>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => void loadMessages(query)}>
            <RefreshCw className="size-4" /> Aggiorna
          </Button>
          <Button size="sm" variant="outline" onClick={() => void unlink()}>
            <Unlink className="size-4" /> Scollega
          </Button>
        </div>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="h-9 pl-9 text-sm"
          placeholder="Cerca in Gmail (es. from:mario is:unread)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void loadMessages(query)
          }}
        />
      </div>

      <div className="divide-y divide-border rounded-lg border border-border">
        {listLoading && (
          <p className="p-4 text-sm text-muted-foreground">
            <Loader2 className="mr-2 inline size-4 animate-spin" /> Carico i messaggi…
          </p>
        )}
        {!listLoading && messages.length === 0 && (
          <p className="p-4 text-sm text-muted-foreground">Nessun messaggio da mostrare.</p>
        )}
        {messages.map((m) => (
          <div key={m.id} className="flex items-start gap-3 p-3">
            <button
              onClick={() => void openMessage(m)}
              className="min-w-0 flex-1 text-left"
            >
              <p
                className={`truncate text-sm ${m.unread ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}
              >
                {senderName(m.from)}
              </p>
              <p className={`truncate text-sm ${m.unread ? 'font-semibold' : ''}`}>{m.subject}</p>
              <p className="truncate text-xs text-muted-foreground">{m.snippet}</p>
            </button>
            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">
                {m.date ? new Date(m.date).toLocaleDateString('it-IT') : ''}
              </span>
              <button
                aria-label="Cestina"
                onClick={() => void trash(m.id)}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {open && (
        <div className="panel p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-base font-semibold">{open.subject}</h3>
              <p className="truncate font-mono text-xs text-muted-foreground">
                {open.from} → {open.to}
              </p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => setOpen(null)}>
              Chiudi
            </Button>
          </div>
          <p className="mt-4 whitespace-pre-wrap text-sm">{open.text}</p>
          <Button
            size="sm"
            className="mt-4"
            variant="secondary"
            onClick={() => {
              const m = /<([^>]+)>/.exec(open.from)
              setComposeTo(m?.[1] ?? open.from)
              setComposeSubject(open.subject.startsWith('Re:') ? open.subject : `Re: ${open.subject}`)
            }}
          >
            Rispondi
          </Button>
        </div>
      )}

      <div className="panel p-5">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          <Send className="size-4 text-primary" /> Scrivi da Gmail
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Questo messaggio parte dal tuo indirizzo Google, in chiaro e senza protezione end-to-end.
        </p>
        <div className="mt-4 space-y-3">
          <Input
            placeholder="Destinatario"
            value={composeTo}
            onChange={(e) => setComposeTo(e.target.value)}
          />
          <Input
            placeholder="Oggetto"
            value={composeSubject}
            onChange={(e) => setComposeSubject(e.target.value)}
          />
          <Textarea
            rows={6}
            placeholder="Testo del messaggio"
            value={composeBody}
            onChange={(e) => setComposeBody(e.target.value)}
          />
          <Button disabled={sending} onClick={() => void send()}>
            {sending && <Loader2 className="size-4 animate-spin" />} Invia da Gmail
          </Button>
        </div>
      </div>
    </div>
  )
}
