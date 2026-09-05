import React from 'react'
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
} from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  name?: string
  email?: string
  topic?: string
  message?: string
  lang?: string
}

const Email = ({ name, email, topic, message, lang }: Props) => (
  <Html lang="it" dir="ltr">
    <Head />
    <Preview>Nuovo messaggio dal modulo contatti di MailCripty</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>MAILCRIPTY</Text>
        <Heading style={heading}>Nuovo messaggio dal modulo contatti</Heading>
        <Text style={meta}>
          Da: {name || '—'} &lt;{email || '—'}&gt;
          <br />
          Motivo: {topic || '—'}
          {lang ? ` · Lingua: ${lang}` : ''}
        </Text>
        <Section style={box}>
          <Text style={content}>{message || ''}</Text>
        </Section>
        <Hr style={hr} />
        <Text style={footer}>
          Rispondendo a questa email scrivi direttamente al mittente.
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (data: Record<string, any>) =>
    `Contatti — ${data['topic'] || 'informazioni'} (${data['email'] || 'senza email'})`,
  displayName: 'Modulo contatti',
  to: 'info@mailcripty.com',
  previewData: {
    name: 'Mario Rossi',
    email: 'mario@example.com',
    topic: 'Piano Enterprise',
    message: 'Buongiorno, vorrei un preventivo per 250 utenti sul nostro dominio.',
    lang: 'it',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }
const container = { padding: '24px 28px', maxWidth: '600px' }
const brand = {
  fontSize: '13px',
  letterSpacing: '3px',
  fontWeight: 700 as const,
  color: '#0b3d91',
  margin: '0 0 16px',
}
const heading = { fontSize: '20px', color: '#0b1220', margin: '0 0 6px' }
const meta = { fontSize: '12px', color: '#5b6472', margin: '0 0 12px', lineHeight: '20px' }
const box = {
  border: '1px solid #cbd7ea',
  borderRadius: '8px',
  backgroundColor: '#f5f8ff',
  padding: '14px 16px',
  margin: '0 0 20px',
}
const content = {
  fontSize: '14px',
  color: '#0b1220',
  lineHeight: '22px',
  margin: 0,
  whiteSpace: 'pre-wrap' as const,
}
const hr = { borderColor: '#e3e8ef', margin: '18px 0' }
const footer = { fontSize: '11px', color: '#7a8493', margin: 0 }
