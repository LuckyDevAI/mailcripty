/** Uses the real reader controls with synthetic messages; no real mail or writes. */
import '../src/styles.css';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '../src/lib/i18n';
import { mailNeighbours } from '../src/lib/mail-navigation';
import { MailReadingActions } from '../src/components/mail/MailReadingActions';
import { MailTranslateProvider } from '../src/components/mail/MailTranslate';
import { EmailToCalendarDialog } from '../src/components/mail/EmailToCalendarDialog';

const messages = [
  { id: 'one', subject: 'Messaggio uno', body: 'Appuntamento il 15 gennaio 2027 alle 14:30.', read: true },
  { id: 'two', subject: 'Messaggio due', body: 'Secondo messaggio.', read: true },
  { id: 'three', subject: 'Messaggio tre', body: 'Terzo messaggio.', read: true },
];
function Harness() {
  const [id, setId] = useState('one');
  const [read, setRead] = useState(true);
  const [action, setAction] = useState('');
  const [calendar, setCalendar] = useState<(typeof messages)[number] | null>(null);
  const message = messages.find((m) => m.id === id)!;
  const { previous, next } = mailNeighbours(messages, id);
  return <main className="m-4 max-w-[600px] rounded-xl border border-border p-3">
    <h1>{message.subject}</h1>
    <MailTranslateProvider text={message.body}>
      <MailReadingActions received deleted={false} read={read} archived={false} spam={false} snoozedUntil={null} canRead
        hasPrevious={!!previous} hasNext={!!next} onRead={setRead} onCalendar={() => setCalendar(message)}
        onSnooze={() => setAction('Posticipata')} onDelete={() => setAction('Cestinata')} onArchive={() => setAction('Archiviata')}
        onNotSpam={() => setAction('Non spam')} onPrevious={() => previous && setId(previous.id)} onNext={() => next && setId(next.id)} />
    </MailTranslateProvider>
    <p role="status">{action}</p>
    <EmailToCalendarDialog userId={null} message={calendar} onClose={() => setCalendar(null)} />
  </main>;
}
export function mountMailActionsHarness() {
  const root = document.createElement('div');
  document.body.replaceChildren(root);
  createRoot(root).render(<QueryClientProvider client={new QueryClient()}><I18nProvider><Harness /></I18nProvider></QueryClientProvider>);
}
