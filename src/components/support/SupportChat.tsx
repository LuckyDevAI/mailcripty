import { useEffect, useRef, useState } from 'react'
import { LifeBuoy, Send, X } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n'
import { TurnstileWidget } from '@/components/contact/TurnstileWidget'
import { supabase } from '@/integrations/supabase/client'
import { hideSupportEmails, useSupportCopy } from '@/lib/support-copy'
import { SupportTicketForm } from './SupportTicketForm'
export const SUPPORT_CHAT_EVENT = 'mailcripty:open-support'
type Msg = { role: 'user' | 'assistant'; content: string; sig?: string }
const FAQ_KEYS = ['support.faq1', 'support.faq2', 'support.faq3', 'support.faq4', 'support.faq5']
export function SupportChat() {
  const { t, lang } = useI18n(); const copy = useSupportCopy(lang)
  const [open, setOpen] = useState(false); const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState(''); const [loading, setLoading] = useState(false)
  const [token, setToken] = useState(''); const [verifyVersion, setVerifyVersion] = useState(0)
  const [signedIn, setSignedIn] = useState(false); const [ticket, setTicket] = useState(false)
  const sessionRef = useRef(''); const scrollRef = useRef<HTMLDivElement>(null)
  useEffect(() => { const handler = () => setOpen(true); window.addEventListener(SUPPORT_CHAT_EVENT, handler); return () => window.removeEventListener(SUPPORT_CHAT_EVENT, handler) }, [])
  useEffect(() => { void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session)); const { data } = supabase.auth.onAuthStateChange((_event, session) => { setSignedIn(!!session); sessionRef.current = '' }); return () => data.subscription.unsubscribe() }, [])
  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }) }, [messages, loading, open, ticket])
  const ready = signedIn || !!token || !!sessionRef.current
  async function send(text: string) {
    const question = text.trim(); if (!question || loading || !ready) return
    const next = [...messages, { role: 'user' as const, content: question }]
    setMessages(next); setInput(''); setLoading(true)
    try {
      const { data } = await supabase.auth.getSession(); const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (data.session) headers['Authorization'] = `Bearer ${data.session.access_token}`
      const res = await fetch('/api/support-chat', { method: 'POST', headers, body: JSON.stringify({ messages: next, token, session: sessionRef.current, lang }) })
      if (!res.ok) {
        if (res.status === 403 || res.status === 401) { sessionRef.current = ''; setToken(''); setVerifyVersion(v => v + 1) }
        throw new Error('unavailable')
      }
      const reader = res.body?.getReader(); if (!reader) throw new Error('unavailable')
      const decoder = new TextDecoder(); let buffer = ''; let final = false
      for (;;) {
        const chunk = await reader.read(); buffer += decoder.decode(chunk.value, { stream: !chunk.done })
        const lines = buffer.split('\n'); buffer = lines.pop() ?? ''
        for (const line of lines) { if (!line) continue; const event = JSON.parse(line) as { reply?: string; sig?: string; session?: string; error?: string }
          if (event.error) throw new Error(event.error)
          if (event.reply && event.sig) { sessionRef.current = event.session ?? ''; setMessages(prev => [...prev, { role: 'assistant', content: event.reply!, sig: event.sig! }]); final = true }
        }
        if (chunk.done) break
      }
      if (!final) throw new Error('unavailable')
    } catch { setMessages(prev => [...prev, { role: 'assistant', content: copy.unavailable }]); setInput(question) }
    finally { setLoading(false) }
  }
  if (!open) return null
  return <section role="dialog" aria-modal="false" aria-label={t('support.title')} className="fixed bottom-4 right-4 z-50 flex h-[min(620px,calc(100dvh-2rem))] w-[min(400px,calc(100vw-2rem))] flex-col rounded-xl border border-border bg-surface-raised text-foreground shadow-2xl">
    <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
      <span className="inline-flex min-w-0 items-center gap-2 font-mono text-xs uppercase tracking-wide"><LifeBuoy className="size-4 shrink-0 text-primary" />{t('support.title')}</span>
      <button type="button" aria-label={t('support.close')} onClick={() => setOpen(false)} className="shrink-0 text-muted-foreground"><X className="size-4" /></button>
    </div>
    <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm">
      <p>{copy.intro}</p>
      <details className="rounded-md border border-border p-2"><summary className="cursor-pointer">{copy.refundQuestion}</summary><p className="pt-2">{copy.refundAnswer}</p></details>
      <div role="log" aria-live="polite" className="space-y-3">
        {messages.map((m, i) => <div key={i} className={m.role === 'user' ? 'ml-auto max-w-[85%] break-words rounded-lg bg-primary px-3 py-2 text-primary-foreground' : 'max-w-full break-words [&_p]:mb-2 [&_ul]:list-disc [&_ul]:ps-4'}>{m.role === 'user' ? m.content : <ReactMarkdown skipHtml components={{ a: ({ href, children }) => href?.startsWith('/') && !href.startsWith('//') ? <a href={href} className="underline">{children}</a> : <span>{children}</span>, img: () => null }}>{hideSupportEmails(m.content)}</ReactMarkdown>}</div>)}
      </div>
      {loading && <p role="status" className="text-xs text-muted-foreground">{t('support.writing')}</p>}
      {!signedIn && !sessionRef.current && !ticket && <><p className="text-xs text-muted-foreground">{copy.verify}</p><TurnstileWidget key={verifyVersion} onToken={setToken} /></>}
      {messages.length === 0 && !ticket && <div className="flex flex-wrap gap-2">{FAQ_KEYS.map(key => <button type="button" key={key} disabled={loading || !ready} onClick={() => void send(t(key))} className="rounded-full border border-border px-3 py-1 text-xs disabled:opacity-50">{t(key)}</button>)}</div>}
      <Button variant="outline" type="button" onClick={() => setTicket(v => !v)} aria-expanded={ticket}>{copy.contact}</Button>
      {ticket && <SupportTicketForm />}
      <Link to="/contatti" className="block text-xs underline">{t('contact.nav')}</Link>
    </div>
    <form onSubmit={e => { e.preventDefault(); void send(input) }} className="flex items-center gap-2 border-t border-border p-3">
      <input aria-label={t('support.placeholder')} value={input} maxLength={4000} onChange={e => setInput(e.target.value)} placeholder={t('support.placeholder')} className="h-9 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-sm" />
      <Button type="submit" size="icon" aria-label={t('contact.send')} disabled={loading || !input.trim() || !ready} className="shrink-0"><Send className="size-4" /></Button>
    </form>
  </section>
}
