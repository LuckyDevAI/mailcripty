/** Browser regression harness, loaded by Playwright through Vite, not an app route. */
import '../src/styles.css';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '../src/lib/i18n';
import { MailHtmlBody } from '../src/components/mail/MailHtmlBody';
import { useMailImageSenders } from '../src/hooks/useMailImageSenders';
import { Button } from '../src/components/ui/button';

function BrowserHarness() {
  const [message, setMessage] = useState(1);
  const preferences = useMailImageSenders('11111111-1111-4111-8111-111111111111');
  const sender = message === 3 ? 'other@invoice.example' : 'billing@invoice.example';
  return (
    <main className="mx-auto max-w-4xl p-6">
      <div className="mb-6 flex flex-wrap gap-2">
        <Button onClick={() => setMessage(1)}>Prima email</Button>
        <Button onClick={() => setMessage(2)}>Seconda email</Button>
        <Button onClick={() => setMessage(3)}>Altro mittente</Button>
      </div>
      <MailHtmlBody key={message} messageId={`test-${message}`} userId="11111111-1111-4111-8111-111111111111" sender={sender} text="Fattura di esempio — Totale 34,95 €" privateKey={null} preferences={preferences} canLoadHtml={false}
        originalHtml={'<h1>Fattura di esempio</h1><p>Documento di prova</p><table style="width:100%;border-collapse:collapse"><tr><th style="text-align:left;padding:12px">Descrizione</th><th>Importo</th></tr><tr><td style="padding:12px">Abbonamento mensile</td><td>34,95 €</td></tr></table><p><a href="https://invoice.example/receipt">Visualizza ricevuta</a></p><img src="https://mail-html-test.invalid/invoice.png" alt="Logo di esempio"><img src="https://mail-html-test.invalid/fixed.png" style="width:600px;height:300px" alt="Immagine con dimensioni fisse"><table width="700"><tr><td>Tabella larga con un testo che deve poter andare a capo senza tagliare il contenuto.</td></tr></table><div style="background-image:url(https://mail-html-test.invalid/css)">Totale: 34,95 €</div><p id="mail-bottom-marker">Fine del messaggio: questa riga deve restare raggiungibile.</p><iframe src="https://mail-html-test.invalid/frame"></iframe><script>window.top.__mailXss=true</script>'}
        className="whitespace-pre-wrap text-sm text-foreground" />
    </main>
  );
}

export function mountMailHtmlHarness() {
  const root = document.createElement('div');
  document.body.replaceChildren(root);
  createRoot(root).render(<QueryClientProvider client={new QueryClient()}><I18nProvider><BrowserHarness /></I18nProvider></QueryClientProvider>);
}