import React from 'react'
import { Body, Button, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

type State = 'soon' | 'today' | 'overdue'
interface Props {
  expiresOn?: string
  state?: State
}

const title = ({ expiresOn = '—', state = 'soon' }: Props) =>
  state === 'overdue'
    ? `Warrant Canary scaduto il ${expiresOn}`
    : state === 'today'
      ? 'Il Warrant Canary scade oggi'
      : `Il Warrant Canary scade il ${expiresOn}`

const Email = (props: Props) => (
  <Html lang="it" dir="ltr">
    <Head />
    <Preview>{title(props)}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>MAILCRIPTY · AMMINISTRAZIONE</Text>
        <Heading style={heading}>{title(props)}</Heading>
        <Text style={content}>
          La dichiarazione non si rinnova da sola. Rileggi le quattro affermazioni e, solo se sono
          ancora tutte vere, firmala e pubblicala dalla sezione Warrant Canary dell'amministrazione.
        </Text>
        <Text style={content}>
          Dopo la scadenza la pagina pubblica mostra che la dichiarazione non è stata rinnovata.
        </Text>
        <Button style={button} href="https://mailcripty.com/admin">Apri l'amministrazione</Button>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (data) => title(data as Props),
  displayName: 'Promemoria Warrant Canary',
  previewData: { expiresOn: '29 gennaio 2027', state: 'soon' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }
const container = { padding: '24px 28px', maxWidth: '600px' }
const brand = { fontSize: '13px', letterSpacing: '3px', fontWeight: 700 as const, color: '#0b3d91', margin: '0 0 16px' }
const heading = { fontSize: '20px', color: '#0b1220', margin: '0 0 12px' }
const content = { fontSize: '14px', color: '#0b1220', lineHeight: '22px', margin: '0 0 12px' }
const button = { backgroundColor: '#0b3d91', color: '#ffffff', padding: '10px 18px', borderRadius: '6px', fontSize: '14px', textDecoration: 'none' }
