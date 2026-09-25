import React from 'react'
import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  percent?: number
  used?: string
  quota?: string
  planName?: string
}

const Email = ({ percent = 80, used = '—', quota = '—', planName = '' }: Props) => (
  <Html lang="it" dir="ltr">
    <Head />
    <Preview>{`Hai usato il ${percent}% dello spazio MailCripty`}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>MAILCRIPTY · SPAZIO</Text>
        <Heading style={heading}>Spazio quasi esaurito: {percent}%</Heading>
        <Text style={content}>
          La tua casella {planName ? `(piano ${planName}) ` : ''}sta usando {used} su {quota}.
          Quando lo spazio finisce potresti non ricevere più nuovi messaggi.
        </Text>
        <Text style={content}>
          Libera spazio svuotando Cestino e Spam, oppure passa a un piano con più spazio.
        </Text>
        <Button style={button} href="https://mailcripty.com/dashboard">Gestisci il piano</Button>
        <Hr style={hr} />
        <Text style={footer}>Avviso automatico, inviato al massimo una volta a settimana.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => `Spazio MailCripty al ${d['percent'] ?? 80}%`,
  displayName: 'Avviso spazio 80%',
  previewData: { percent: 83, used: '8.3 GB', quota: '10 GB', planName: 'PRO' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }
const container = { padding: '24px 28px', maxWidth: '600px' }
const brand = { fontSize: '13px', letterSpacing: '3px', fontWeight: 700 as const, color: '#0b3d91', margin: '0 0 16px' }
const heading = { fontSize: '20px', color: '#0b1220', margin: '0 0 12px' }
const content = { fontSize: '14px', color: '#0b1220', lineHeight: '22px', margin: '0 0 12px' }
const button = { backgroundColor: '#0b3d91', color: '#ffffff', padding: '10px 18px', borderRadius: '6px', fontSize: '14px', textDecoration: 'none' }
const hr = { borderColor: '#e3e8ef', margin: '20px 0' }
const footer = { fontSize: '11px', color: '#7a8493', margin: '0' }
