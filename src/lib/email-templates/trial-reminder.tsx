import React from 'react'
import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  endDate?: string
}

const Email = ({ endDate = '—' }: Props) => (
  <Html lang="it" dir="ltr">
    <Head />
    <Preview>Il tuo piano Pro partirà tra 10 giorni, salvo disdetta</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>MAILCRIPTY · PROVA GRATUITA</Text>
        <Heading style={heading}>Mancano 10 giorni alla fine della prova</Heading>
        <Text style={content}>
          La tua prova gratuita di 30 giorni termina il {endDate}. Da quel giorno, salvo disdetta,
          parte il piano Pro: 10 € il primo anno, con 10 GB di spazio cifrato.
        </Text>
        <Text style={content}>
          Se non vuoi continuare, puoi disdire prima di quella data dalla pagina del tuo account:
          non ti verrà addebitato nulla.
        </Text>
        <Button style={button} href="https://mailcripty.com/dashboard">Gestisci l'abbonamento</Button>
        <Hr style={hr} />
        <Text style={content}>
          Your 30-day free trial ends on {endDate}. Unless you cancel, MailCripty Pro starts then
          (€10 for the first year, 10 GB). You can cancel anytime before that date from your account.
        </Text>
        <Text style={footer}>Promemoria automatico inviato una sola volta, 10 giorni prima della fine della prova.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: 'Il tuo piano Pro partirà tra 10 giorni (salvo disdetta)',
  displayName: 'Promemoria fine prova (20° giorno)',
  previewData: { endDate: '6 dicembre 2026' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }
const container = { padding: '24px 28px', maxWidth: '600px' }
const brand = { fontSize: '13px', letterSpacing: '3px', fontWeight: 700 as const, color: '#0b3d91', margin: '0 0 16px' }
const heading = { fontSize: '20px', color: '#0b1220', margin: '0 0 12px' }
const content = { fontSize: '14px', color: '#0b1220', lineHeight: '22px', margin: '0 0 12px' }
const button = { backgroundColor: '#0b3d91', color: '#ffffff', padding: '10px 18px', borderRadius: '6px', fontSize: '14px', textDecoration: 'none' }
const hr = { borderColor: '#e3e8ef', margin: '20px 0' }
const footer = { fontSize: '11px', color: '#7a8493', margin: '0' }
