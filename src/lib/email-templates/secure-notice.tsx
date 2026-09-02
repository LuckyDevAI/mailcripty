import React from 'react'
import {
  Body,
  Button,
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
  senderAddress?: string
  link?: string
  expiresLabel?: string
}

const Email = ({ senderAddress, link, expiresLabel }: Props) => (
  <Html lang="it" dir="ltr">
    <Head />
    <Preview>Hai un messaggio protetto su MailCripty</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>MAILCRIPTY</Text>

        <Heading style={heading}>Hai ricevuto un messaggio protetto</Heading>
        <Text style={meta}>Mittente: {senderAddress || 'utente MailCripty'}</Text>

        <Section style={box}>
          <Text style={content}>
            Il contenuto non viaggia in questa email: resta cifrato e si apre solo nella
            cassetta sicura MailCripty, con il codice di accesso che il mittente ti comunica
            separatamente. Non serve creare un account.
          </Text>
        </Section>

        <Button style={button} href={link}>
          Apri il messaggio protetto
        </Button>

        <Text style={meta}>Il link scade il {expiresLabel || 'tra 10 giorni'}.</Text>
        <Hr style={hr} />
        <Text style={footer}>
          Se non ti aspettavi questo messaggio, puoi ignorare questa email: senza il codice di
          accesso nessuno può leggerne il contenuto.
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: () => 'Hai un messaggio protetto su MailCripty',
  displayName: 'Messaggio protetto (cassetta sicura)',
  previewData: {
    senderAddress: 'mario@mailcripty.com',
    link: 'https://mailcripty.com/sicuro/abc123',
    expiresLabel: '31/12/2026',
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
const meta = { fontSize: '12px', color: '#5b6472', margin: '0 0 12px' }
const box = {
  border: '1px solid #cbd7ea',
  borderRadius: '8px',
  backgroundColor: '#f5f8ff',
  padding: '14px 16px',
  margin: '0 0 20px',
}
const content = { fontSize: '14px', color: '#0b1220', lineHeight: '22px', margin: 0 }
const button = {
  backgroundColor: '#0b3d91',
  color: '#ffffff',
  fontSize: '14px',
  borderRadius: '8px',
  padding: '13px 22px',
  fontWeight: 700 as const,
  textDecoration: 'none',
}
const hr = { borderColor: '#e3e8ef', margin: '18px 0' }
const footer = { fontSize: '11px', color: '#7a8493', margin: 0 }
