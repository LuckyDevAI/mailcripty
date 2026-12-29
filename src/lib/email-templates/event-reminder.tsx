import React from 'react'
import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Text,
} from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  title?: string
  when?: string
  location?: string
  description?: string
  reminder?: string
}

const Email = ({ title, when, location, description, reminder }: Props) => (
  <Html lang="it" dir="ltr">
    <Head />
    <Preview>{`Promemoria: ${title || 'evento'}`}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>MAILCRIPTY · CALENDARIO</Text>
        <Heading style={heading}>{title || 'Evento'}</Heading>
        <Text style={meta}>Quando: {when || '—'}</Text>
        {location ? <Text style={meta}>Dove: {location}</Text> : null}
        {reminder ? <Text style={meta}>{reminder}</Text> : null}
        <Hr style={hr} />
        {description ? <Text style={content}>{description}</Text> : null}
        <Text style={footer}>Promemoria automatico dal tuo calendario MailCripty.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (data: Record<string, any>) => `Promemoria: ${data['title'] || 'evento'}`,
  displayName: 'Promemoria evento',
  previewData: {
    title: 'Riunione di progetto',
    when: 'lunedì 1 settembre 2026, 10:00',
    location: 'Videochiamata',
    description: 'Revisione delle attività settimanali.',
    reminder: "Avviso 3 giorni prima dell'evento.",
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
const meta = { fontSize: '13px', color: '#5b6472', margin: '0 0 4px' }
const hr = { borderColor: '#e3e8ef', margin: '16px 0' }
const content = {
  fontSize: '14px',
  color: '#0b1220',
  lineHeight: '22px',
  whiteSpace: 'pre-wrap' as const,
}
const footer = { fontSize: '11px', color: '#7a8493', margin: '16px 0 0' }
