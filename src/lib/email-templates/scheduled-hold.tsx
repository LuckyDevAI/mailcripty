import React from 'react';
import { Body, Container, Head, Heading, Hr, Html, Preview, Text } from '@react-email/components';
import type { TemplateEntry } from './registry';
import { SCHEDULED_HOLD_TEXT, type ScheduledHoldReason } from '@/lib/mail-cron-rules';

interface Props {
  reason?: ScheduledHoldReason;
  /** Data e ora previste per l'invio, già formattate. */
  scheduledFor?: string;
}

const Email = ({ reason, scheduledFor }: Props) => {
  const info = SCHEDULED_HOLD_TEXT[reason ?? 'account_suspended'];
  return (
    <Html lang="it" dir="ltr">
      <Head />
      <Preview>Un tuo messaggio programmato non è partito</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={brand}>MAILCRIPTY</Text>
          <Heading style={heading}>Un tuo messaggio programmato non è partito</Heading>
          <Text style={content}>
            Il messaggio che avevi programmato{scheduledFor ? ` per il ${scheduledFor}` : ''} non è stato inviato.
          </Text>
          <Text style={content}><strong>Motivo:</strong> {info.it}</Text>
          <Text style={content}>{info.nextIt}</Text>
          <Hr style={hr} />
          <Heading as="h2" style={subheading}>A scheduled message was not sent</Heading>
          <Text style={content}><strong>Reason:</strong> {info.en}</Text>
          <Text style={content}>{info.nextEn}</Text>
          <Hr style={hr} />
          <Text style={footer}>
            Trovi il messaggio nella cartella «Programmati» di MailCripty. Per assistenza usa il modulo di
            supporto all'interno dell'app.
          </Text>
        </Container>
      </Body>
    </Html>
  );
};

export const template = {
  component: Email,
  subject: 'MailCripty: un messaggio programmato non è partito',
  displayName: 'Invio programmato in sospeso',
  previewData: { reason: 'external_paused', scheduledFor: '25/12/2026, 18:00' },
} satisfies TemplateEntry;

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' };
const container = { margin: '0 auto', padding: '24px', maxWidth: '560px' };
const brand = { fontSize: '13px', fontWeight: 700, letterSpacing: '2px', color: '#111827', margin: '0 0 16px' };
const heading = { fontSize: '20px', color: '#111827', margin: '0 0 12px' };
const subheading = { fontSize: '16px', color: '#111827', margin: '0 0 8px' };
const content = { fontSize: '15px', lineHeight: '22px', color: '#1f2937', margin: '0 0 10px' };
const hr = { borderColor: '#e5e7eb', margin: '18px 0' };
const footer = { fontSize: '12px', lineHeight: '18px', color: '#6b7280', margin: 0 };
