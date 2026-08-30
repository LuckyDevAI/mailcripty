import * as React from 'react'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Text,
} from '@react-email/components'

interface InviteEmailProps {
  siteName: string
  siteUrl: string
  confirmationUrl: string
}

export const InviteEmail = ({
  siteName,
  siteUrl,
  confirmationUrl,
}: InviteEmailProps) => (
  <Html lang="en" dir="ltr">
    <Head>
      <style>{darkModeCss}</style>
    </Head>
    <Preview>You've been invited to join {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>You've been invited</Heading>
        <Text style={text}>
          You've been invited to join{' '}
          <Link href={siteUrl} style={link}>
            <strong>{siteName}</strong>
          </Link>
          . Click the button below to accept the invitation and create your
          account.
        </Text>
        <Button className="dm-btn" style={button} href={confirmationUrl}>
          Accept Invitation
        </Button>
        <Text style={footer}>
          If you weren't expecting this invitation, you can safely ignore this
          email.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default InviteEmail

const main = { backgroundColor: '#0d1526', fontFamily: 'Arial, Helvetica, sans-serif', margin: '0', padding: '24px 0' }
const container = {
  padding: '28px 32px',
  maxWidth: '560px',
  backgroundColor: '#111c33',
  border: '1px solid #23324f',
  borderRadius: '14px',
}
const h1 = {
  fontSize: '22px',
  fontWeight: 'bold' as const,
  color: '#eaf1ff',
  margin: '0 0 20px',
}
const text = {
  fontSize: '14px',
  color: '#b6c4de',
  lineHeight: '1.5',
  margin: '0 0 25px',
}
const link = { color: '#6f9bff', textDecoration: 'underline' }
const button = {
  backgroundColor: '#2f6bf3',
  color: '#ffffff',
  fontSize: '14px',
  border: '1px solid #2f6bf3',
  borderRadius: '8px',
  padding: '13px 22px',
  fontWeight: 'bold' as const,
  textDecoration: 'none',
}
const footer = { fontSize: '12px', color: '#7d8ca8', margin: '30px 0 0' }
// Rendered as a text child, which React may HTML-escape: keep this CSS free of >, &, and quotes.
const darkModeCss = `
  @media (prefers-color-scheme: dark) {
    .dm-btn { background-color: #2f6bf3 !important; color: #ffffff !important; }
  }
  [data-ogsc] .dm-btn { background-color: #2f6bf3 !important; color: #ffffff !important; }
  [data-ogsb] .dm-btn { background-color: #2f6bf3 !important; color: #ffffff !important; }
`
