/** Browser regression harness for translated HTML mail, loaded by Playwright through Vite, not an app route. */
import '../src/styles.css';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '../src/lib/i18n';
import { MailHtmlBody } from '../src/components/mail/MailHtmlBody';
import { MailTranslateButton, MailTranslateProvider, MailTranslatedBody } from '../src/components/mail/MailTranslate';
import { useMailImageSenders } from '../src/hooks/useMailImageSenders';
import { Toaster } from '../src/components/ui/sonner';

const TEXT = 'Welcome to the weekly update. We have shipped new features for you and your team. Read the full story at https://news.example/update and write to team@news.example with your questions.';
const HTML = '<table style="width:100%;background-color:#0b5d3b"><tr><td style="padding:24px;color:#ffffff"><h1 style="color:#ffffff">Welcome to the weekly update</h1></td></tr></table><p>We have shipped <b>new features</b> for you and your team.</p><p><a href="https://news.example/update" style="display:inline-block;padding:12px;background-color:#1d4ed8;color:#ffffff">Read the full story</a></p><p>Write to team@news.example with your questions.</p>';

function Harness() {
  const preferences = useMailImageSenders('11111111-1111-4111-8111-111111111111');
  return (
    <main className="mx-auto max-w-4xl p-6">
      <MailTranslateProvider text={TEXT}>
        <MailTranslateButton />
        <MailTranslatedBody original={
          <MailHtmlBody messageId="translate-test" userId="11111111-1111-4111-8111-111111111111" sender="news@news.example" text={TEXT} privateKey={null} preferences={preferences} canLoadHtml={false} originalHtml={HTML} className="whitespace-pre-wrap text-sm text-foreground" />
        } />
      </MailTranslateProvider>
      <Toaster />
    </main>
  );
}

export function mountMailTranslateHarness() {
  const root = document.createElement('div');
  document.body.replaceChildren(root);
  createRoot(root).render(<QueryClientProvider client={new QueryClient()}><I18nProvider><Harness /></I18nProvider></QueryClientProvider>);
}
