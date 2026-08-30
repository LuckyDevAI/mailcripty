import * as React from 'react'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Text,
} from '@react-email/components'

interface RecoveryEmailProps {
  siteName: string
  confirmationUrl: string
}

export const RecoveryEmail = ({
  siteName,
  confirmationUrl,
}: RecoveryEmailProps) => (
  <Html lang="en" dir="ltr">
    <Head>
      <style>{darkModeCss}</style>
    </Head>
    <Preview>Reset your password for {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Reset your password</Heading>
        <Text style={text}>
          We received a request to reset your password for {siteName}. Click
          the button below to choose a new password.
        </Text>
        <Button className="dm-btn" style={button} href={confirmationUrl}>
          Reset Password
        </Button>
        <Text style={footer}>
          If you didn't request a password reset, you can safely ignore this
          email. Your password will not be changed.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default RecoveryEmail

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
