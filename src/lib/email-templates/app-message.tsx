import React from 'react';
import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components';
import type { TemplateEntry } from './registry';
import { Linkified } from './linkify';

interface Props {
  /** Nome dell'applicazione esterna che ha richiesto l'invio. */
  appName?: string;
  subject?: string;
  body?: string;
}

const Email = ({ appName, subject, body }: Props) => (
  <Html lang="it" dir="ltr">
    <Head />
    <Preview>{subject || 'Messaggio di servizio'}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>MAILCRIPTY</Text>
        {appName ? <Text style={meta}>Inviato per conto di {appName}</Text> : null}

        <Heading style={heading}>{subject || '(nessun oggetto)'}</Heading>
        <Hr style={hr} />
        <Section>
          <Text style={content}>
            <Linkified text={body || ''} />
          </Text>
        </Section>
        <Hr style={hr} />
        <Text style={footer}>
          Questa email è stata spedita dal servizio di invio di MailCripty per un'applicazione
          collegata. Se non riconosci il messaggio, rispondi a questa email e verrai messo in
          contatto con chi lo ha inviato.
        </Text>
      </Container>
    </Body>
  </Html>
);

export const template = {
  component: Email,
  subject: (data: Record<string, any>) =>
    String(data['subject'] || 'Messaggio di servizio').trim(),
  displayName: "Messaggio di un'applicazione collegata",
  previewData: {
    appName: 'Il mio sito',
    subject: 'Conferma della richiesta',
    body: 'Grazie! Hai inviato la tua richiesta la riceverai a breve.',
  },
} satisfies TemplateEntry;

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' };
const container = { padding: '24px 28px', maxWidth: '600px' };
const brand = {
  fontSize: '13px',
  letterSpacing: '3px',
  fontWeight: 700 as const,
  color: '#0b3d91',
  margin: '0 0 4px',
};
const meta = { fontSize: '12px', color: '#5b6472', margin: '0 0 16px' };
const heading = { fontSize: '20px', color: '#0b1220', margin: '0 0 6px' };
const hr = { borderColor: '#e3e8ef', margin: '16px 0' };
const content = {
  fontSize: '14px',
  color: '#0b1220',
  lineHeight: '22px',
  whiteSpace: 'pre-wrap' as const,
};
const footer = { fontSize: '11px', color: '#7a8493', margin: 0 };
