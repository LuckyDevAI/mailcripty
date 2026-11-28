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
  invoiceNumber?: string
  amount?: string
  billedAt?: string
  planName?: string
  pdfUrl?: string
}

const Email = ({ invoiceNumber, amount, billedAt, planName, pdfUrl }: Props) => (
  <Html lang="it" dir="ltr">
    <Head />
    <Preview>La tua fattura MailCripty {invoiceNumber || ''} è disponibile</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>MAILCRIPTY</Text>

        <Heading style={heading}>Fattura {invoiceNumber || ''}</Heading>
        <Text style={intro}>
          Grazie per il tuo abbonamento. Qui sotto trovi il riepilogo del pagamento e il PDF della
          fattura.
        </Text>

        <Section style={box}>
          <Text style={row}>
            <span style={label}>Piano</span> {planName || 'Abbonamento MailCripty'}
          </Text>
          <Text style={row}>
            <span style={label}>Importo</span> {amount || '—'}
          </Text>
          <Text style={row}>
            <span style={label}>Data</span> {billedAt || '—'}
          </Text>
          <Text style={rowLast}>
            <span style={label}>Numero</span> {invoiceNumber || '—'}
          </Text>
        </Section>

        {pdfUrl ? (
          <Button href={pdfUrl} style={button}>
            Scarica la fattura in PDF
          </Button>
        ) : null}

        <Text style={note}>
          Il link al PDF ha una durata limitata: puoi sempre riscaricare tutte le fatture dalla
          sezione “Fatture” della tua dashboard MailCripty.
        </Text>

        <Hr style={hr} />
        <Text style={footer}>
          MailCripty — email cifrata end-to-end. Questa comunicazione riguarda il tuo abbonamento.
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (data: Record<string, any>) =>
    `Fattura MailCripty ${data['invoiceNumber'] || ''}`.trim(),
  displayName: 'Fattura abbonamento',
  previewData: {
    invoiceNumber: 'INV-1042',
    amount: '10,00 €',
    billedAt: '30/08/2026',
    planName: 'MailCripty Pro · 15 GB',
    pdfUrl: 'https://example.com/fattura.pdf',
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
const heading = { fontSize: '20px', color: '#0b1220', margin: '0 0 8px' }
const intro = { fontSize: '14px', color: '#3b4453', lineHeight: '22px', margin: '0 0 18px' }
const box = {
  border: '1px solid #e3e8ef',
  borderRadius: '8px',
  backgroundColor: '#f7f9fc',
  padding: '14px 18px',
  margin: '0 0 20px',
}
const row = { fontSize: '14px', color: '#0b1220', margin: '0 0 8px' }
const rowLast = { fontSize: '14px', color: '#0b1220', margin: 0 }
const label = { display: 'inline-block', width: '90px', color: '#5b6472', fontSize: '12px' }
const button = {
  backgroundColor: '#0b3d91',
  color: '#ffffff',
  borderRadius: '8px',
  padding: '12px 22px',
  fontSize: '14px',
  fontWeight: 700 as const,
  textDecoration: 'none',
}
const note = { fontSize: '12px', color: '#5b6472', lineHeight: '19px', margin: '18px 0 0' }
const hr = { borderColor: '#e3e8ef', margin: '20px 0 12px' }
const footer = { fontSize: '11px', color: '#7a8493', margin: 0 }
