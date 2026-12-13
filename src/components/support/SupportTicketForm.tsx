import { useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { TurnstileWidget } from '@/components/contact/TurnstileWidget'
import { resetTurnstile } from '@/lib/turnstile'
import { useI18n } from '@/lib/i18n'
import { SUPPORT_TOPICS } from '@/lib/support-ticket'
import { useSupportCopy } from '@/lib/support-copy'
import { supabase } from '@/integrations/supabase/client'
export function SupportTicketForm() {
  const { t, lang } = useI18n(); const copy = useSupportCopy(lang)
  const [busy, setBusy] = useState(false); const [done, setDone] = useState(false); const [error, setError] = useState(false); const [token, setToken] = useState(''); const widget = useRef<string | null>(null)
  const field = 'w-full min-w-0 rounded-md border border-border bg-surface px-2 py-2 text-sm'
  if (done) return <p role="status" className="rounded-md border border-primary p-3">{t('contact.ok')}</p>
  return <form className="space-y-3 rounded-lg border border-border p-3" onSubmit={async e => {
    e.preventDefault(); if (busy) return; const values = new FormData(e.currentTarget); setBusy(true); setError(false)
    try { const { data } = await supabase.auth.getSession(); const headers: Record<string, string> = { 'Content-Type': 'application/json' }; if (data.session) headers['Authorization'] = `Bearer ${data.session.access_token}`
      const res = await fetch('/api/support-ticket', { method: 'POST', headers, body: JSON.stringify({ ...Object.fromEntries(values), token, lang }) }); const result = await res.json() as { ok?: boolean }; if (res.ok && result.ok) setDone(true); else setError(true)
    } catch { setError(true) } finally { setBusy(false); resetTurnstile(widget.current); setToken('') }
  }}>
    <h2 className="font-semibold">{copy.contact}</h2>
    <label className="block">{t('contact.name')}<input name="name" required minLength={2} maxLength={100} autoComplete="name" className={field} disabled={busy} /></label>
    <label className="block">{t('contact.email')}<input name="email" required type="email" maxLength={255} autoComplete="email" className={field} disabled={busy} /></label>
    <label className="flex items-center gap-2"><span className="w-20 shrink-0">{copy.subject}</span><input name="subject" required minLength={3} maxLength={150} className={`${field} flex-1 border-ring`} disabled={busy} /></label>
    <label className="block">{t('contact.topic')}<select name="topic" className={field} disabled={busy}>{SUPPORT_TOPICS.map(v => <option key={v} value={v}>{t(`contact.topic.${v}`)}</option>)}</select></label>
    <label className="block">{t('contact.message')}<textarea name="message" required minLength={10} maxLength={2000} rows={4} className={field} disabled={busy} /></label>
    <input name="company_website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
    <TurnstileWidget onToken={setToken} onWidget={id => { widget.current = id }} />
    <p className="text-xs text-muted-foreground">{t('contact.privacy')} <Link to="/privacy" className="underline">{t('footer.privacy')}</Link></p>
    {error && <p role="alert">{copy.unavailable}</p>}
    <Button type="submit" disabled={busy || !token}>{busy ? t('contact.sending') : t('contact.send')}</Button>
  </form>
}
