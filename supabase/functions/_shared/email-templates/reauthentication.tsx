/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'

import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Preview,
  Section,
  Text,
} from 'npm:@react-email/components@0.0.22'

interface ReauthenticationEmailProps {
  token: string
}

const LOGO_URL = 'https://rgxgmhnwfbhsvthdwtqt.supabase.co/storage/v1/object/public/email-assets/clinlix-logo.png'

export const ReauthenticationEmail = ({ token }: ReauthenticationEmailProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>Your Clinlix verification code</Preview>
    <Body style={main}>
      <Section style={topBar} />
      <Container style={container}>
        <Section style={header}>
          <Img src={LOGO_URL} alt="Clinlix" width="110" height="auto" style={logo} />
        </Section>
        <Hr style={divider} />
        <Section style={contentCard}>
          <Heading style={h1}>Verification code</Heading>
          <Text style={text}>Use the code below to confirm your identity:</Text>
          <Section style={codeContainer}>
            <Text style={codeStyle}>{token}</Text>
          </Section>
          <Text style={hint}>
            This code will expire shortly. If you didn't request this, you can safely ignore this email.
          </Text>
        </Section>
        <Hr style={divider} />
        <Section style={footer}>
          <Text style={footerBrand}>Clinlix</Text>
          <Text style={footerText}>Professional home cleaning, on your terms.</Text>
          <Text style={footerMuted}>
            This is an automated security email from Clinlix.
          </Text>
          <Text style={copyright}>© {new Date().getFullYear()} Clinlix. All rights reserved.</Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export default ReauthenticationEmail

const brand = '#0f172a'
const mutedText = '#64748b'
const fontStack = "'Uber Move Text', 'Uber Move', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"

const main = { backgroundColor: '#ffffff', fontFamily: fontStack }
const topBar = { backgroundColor: brand, height: '4px', width: '100%' }
const container = { maxWidth: '480px', margin: '0 auto', padding: '0 24px' }
const header = { padding: '28px 0 16px', textAlign: 'center' as const }
const logo = { margin: '0 auto' }
const divider = { borderColor: '#e2e8f0', margin: '0' }
const contentCard = { padding: '32px 0' }
const h1 = { fontSize: '24px', fontWeight: '700' as const, color: brand, margin: '0 0 16px', lineHeight: '1.3', fontFamily: "'Uber Move', 'Uber Move Text', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" }
const text = { fontSize: '15px', color: '#334155', lineHeight: '1.7', margin: '0 0 24px' }
const codeContainer = { textAlign: 'center' as const, margin: '0 0 24px', padding: '16px', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }
const codeStyle = { fontFamily: 'Courier, monospace', fontSize: '28px', fontWeight: '700' as const, color: brand, letterSpacing: '4px', margin: '0' }
const hint = { fontSize: '13px', color: mutedText, lineHeight: '1.6', margin: '0' }
const footer = { padding: '24px 0 32px', textAlign: 'center' as const }
const footerBrand = { fontSize: '16px', fontWeight: '700' as const, color: brand, margin: '0 0 4px', fontFamily: "'Uber Move', 'Uber Move Text', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" }
const footerText = { fontSize: '13px', color: '#475569', margin: '0 0 16px' }
const footerMuted = { fontSize: '12px', color: '#94a3b8', lineHeight: '1.6', margin: '0 0 8px' }
const copyright = { fontSize: '11px', color: '#cbd5e1', margin: '8px 0 0' }
