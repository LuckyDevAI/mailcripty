// Synthetic mail only: no real account, mailbox or attachment writes.
import '../src/styles.css';
import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MailHtmlBody } from '../src/components/mail/MailHtmlBody';
import { MailFormatSettingsForm } from '../src/components/mail/MailFormatSettings';
import { MailTranslateButton, MailTranslateProvider } from '../src/components/mail/MailTranslate';
import { Toaster } from '../src/components/ui/sonner';
import { buildContentSecurityPolicy } from '../src/lib/security-headers';

function Harness() {
  const [allowed, setAllowed] = useState(false);
  const [onlyText, setOnlyText] = useState(false);
  const [message, setMessage] = useState(1);
  const text = message === 1 ? 'Questo è un messaggio per la tua riunione con il tuo gruppo.' : 'Questo è un altro messaggio per la tua riunione.';
  const html = `<p>${text}</p><img alt="Invito" src="https://ocr.example/invito.png">`;
  return <main className="mx-auto max-w-5xl p-4">
    <button onClick={() => setMessage((m) => m === 1 ? 2 : 1)}>Cambia messaggio</button>
    <MailTranslateProvider key={message} text={text}>
      <MailTranslateButton />
      <MailHtmlBody messageId={`synthetic-${message}`} userId={null} sender="synthetic@example.com" text={text} privateKey={null} originalHtml={html} canLoadHtml={false}
        preferences={{ allowedSenders: allowed ? ['synthetic@example.com'] : [], textSenders: onlyText ? ['synthetic@example.com'] : [], loading: false, saving: false,
          setAllowed: async (_, value) => setAllowed(value), setTextOnly: async (_, value) => setOnlyText(value) }} />
    </MailTranslateProvider>
    <MailFormatSettingsForm preferences={{ textSenders: onlyText ? ['synthetic@example.com'] : [], loading: false, saving: false, setTextOnly: async (_, value) => setOnlyText(value) }} />
    <Toaster />
  </main>;
}
export function mountMailOcrHarness() {
  const meta = document.createElement('meta');
  meta.httpEquiv = 'Content-Security-Policy';
  // Exercise the public runtime policy, not a relaxed OCR-specific policy.
  meta.content = buildContentSecurityPolicy({ isDev: false, host: 'mailcripty.com' }).replace(/; report-uri[^;]*/g, '').replace(/; report-to[^;]*/g, '');
  document.head.append(meta);
  const root = document.createElement('div');
  document.body.replaceChildren(root);
  createRoot(root).render(<QueryClientProvider client={new QueryClient()}><Harness /></QueryClientProvider>);
}