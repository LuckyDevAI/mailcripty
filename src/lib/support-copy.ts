import { useEffect, useState } from 'react'
export type SupportCopy = { intro: string; contact: string; refundQuestion: string; refundAnswer: string; subject: string; unavailable: string; verify: string }
const english: SupportCopy = { intro: 'I am the MailCripty AI assistant. You can ask me questions without signing in. Never share passwords, recovery codes or confidential emails here.', contact: 'Contact support', refundQuestion: 'What happens if I delete my account?', refundAnswer: 'Voluntary account deletion immediately and irreversibly removes your data and access. Emails already delivered to other MailCripty users stay with their recipients. It does not entitle you to a full or partial refund for the remaining paid subscription period. Mandatory legal rights remain unaffected.', subject: 'Subject', unavailable: 'I cannot answer right now. Please use the support form.', verify: 'Complete the anti-robot check before sending.' }
const loaders = import.meta.glob<SupportCopy>('./i18n/support/*.json', { import: 'default' })
const copies: Record<string, SupportCopy> = { en: english, 'en-US': english }
const pending: Record<string, Promise<void>> = {}
export function ensureSupportCopy(lang: string): Promise<void> {
  const loader = loaders[`./i18n/support/${lang}.json`]
  if (!loader || copies[lang]) return Promise.resolve()
  return pending[lang] ??= loader().then(value => { copies[lang] = value }).catch(() => { delete pending[lang] })
}
export function useSupportCopy(lang: string) {
  const [copy, setCopy] = useState<{ lang: string; value: SupportCopy }>({ lang: 'en', value: english })
  useEffect(() => { let active = true; void ensureSupportCopy(lang).then(() => { if (active) setCopy({ lang, value: copies[lang] ?? english }) }); return () => { active = false } }, [lang])
  return copies[lang] ?? (copy.lang === lang ? copy.value : english)
}
export function hideSupportEmails(text: string) { return text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '/contatti') }
