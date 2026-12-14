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
import { Linkified } from './linkify'


interface Props {
  senderAddress?: string
  subject?: string
  body?: string
}

const Email = ({ senderAddress, subject, body }: Props) => (
  <Html lang="it" dir="ltr">
    <Head />
    <Preview>{subject || 'Nuovo messaggio da MailCripty'}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>MAILCRIPTY</Text>

        <Section style={warningBox}>
          <Text style={warningText}>
            ATTENZIONE: QUESTA EMAIL NON È CRIPTATA.
          </Text>
          <Text style={warningSub}>
            Il destinatario non è un account MailCripty, quindi il messaggio viaggia in chiaro
            come una normale email e non è protetto da cifratura end-to-end.
          </Text>
        </Section>

        <Heading style={heading}>{subject || '(nessun oggetto)'}</Heading>
        <Text style={meta}>Da: {senderAddress || 'utente MailCripty'}</Text>
        <Hr style={hr} />
        <Text style={content}>
          <Linkified text={body || ''} />
        </Text>
        <Hr style={hr} />
        <Text style={userNotice}>
          Questo messaggio è stato scritto e inviato da {senderAddress || 'un utente'}, che usa il
          servizio di posta MailCripty. Non è una comunicazione ufficiale di MailCripty, che non ne
          ha scritto né verificato il contenuto. Per segnalare un abuso:{' '}
          <a href="https://mailcripty.com/contatti" style={footerLink}>mailcripty.com/contatti</a>.
        </Text>
        <Text style={userNotice}>
          This message was written and sent by a user of the MailCripty mail service. It is not an
          official MailCripty communication.
        </Text>
        <Text style={footer}>
          Inviato con MailCripty. Per scambiare messaggi cifrati end-to-end, crea un account
          gratuito su <a href="https://mailcripty.com" style={footerLink}>mailcripty.com</a> e
          rispondi da lì.
        </Text>

      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (data: Record<string, any>) =>
    `[NON CIFRATA] ${data['subject'] || 'Messaggio da MailCripty'}`,
  displayName: 'Messaggio esterno (non cifrato)',
  previewData: {
    senderAddress: 'mario@mailcripty.com',
    subject: 'Ciao dal circuito MailCripty',
    body: 'Questo è un messaggio di prova inviato a un indirizzo esterno.',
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
const warningBox = {
  border: '2px solid #d10f0f',
  borderRadius: '8px',
  backgroundColor: '#fff5f5',
  padding: '12px 16px',
  margin: '0 0 20px',
}
const warningText = {
  color: '#d10f0f',
  fontWeight: 700 as const,
  fontSize: '15px',
  margin: '0 0 6px',
}
const warningSub = { color: '#d10f0f', fontWeight: 700 as const, fontSize: '12px', margin: 0 }
const heading = { fontSize: '20px', color: '#0b1220', margin: '0 0 6px' }
const meta = { fontSize: '12px', color: '#5b6472', margin: '0 0 12px' }
const hr = { borderColor: '#e3e8ef', margin: '16px 0' }
const content = { fontSize: '14px', color: '#0b1220', lineHeight: '22px', whiteSpace: 'pre-wrap' as const }
const userNotice = { fontSize: '11px', color: '#5b6472', margin: '0 0 8px', lineHeight: '16px' }
const footer = { fontSize: '11px', color: '#7a8493', margin: 0 }
const footerLink = { color: '#0b3d91', textDecoration: 'underline' as const }

