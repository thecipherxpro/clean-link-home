/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from 'npm:@react-email/components@0.0.22'

interface EmailChangeEmailProps {
  siteName: string
  email: string
  newEmail: string
  confirmationUrl: string
}

const LOGO_URL = 'https://rgxgmhnwfbhsvthdwtqt.supabase.co/storage/v1/object/public/email-assets/clinlix-logo.png'

export const EmailChangeEmail = ({
  siteName,
  email,
  newEmail,
  confirmationUrl,
}: EmailChangeEmailProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>Confirm your email change for Clinlix</Preview>
    <Body style={main}>
      <Section style={topBar} />
      <Container style={container}>
        <Section style={header}>
          <Img src={LOGO_URL} alt="Clinlix" width="110" height="auto" style={logo} />
        </Section>
        <Hr style={divider} />
        <Section style={contentCard}>
          <Heading style={h1}>Confirm email change</Heading>
          <Text style={text}>
            You requested to change your email from{' '}
            <Link href={`mailto:${email}`} style={link}>{email}</Link>{' '}
            to{' '}
            <Link href={`mailto:${newEmail}`} style={link}>{newEmail}</Link>.
          </Text>
          <Text style={text}>Click the button below to confirm the change:</Text>
          <Section style={buttonContainer}>
            <Button style={button} href={confirmationUrl}>
              Confirm Email Change
            </Button>
          </Section>
          <Text style={hint}>
            If the button doesn't work, copy and paste the link into your browser.
          </Text>
        </Section>
        <Hr style={divider} />
        <Section style={footer}>
          <Text style={footerBrand}>Clinlix</Text>
          <Text style={footerText}>Professional home cleaning, on your terms.</Text>
          <Text style={footerMuted}>
            If you didn't request this change, please secure your account immediately.
          </Text>
          <Text style={copyright}>© {new Date().getFullYear()} Clinlix. All rights reserved.</Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export default EmailChangeEmail

const brand = '#0f172a'
const brandLight = '#f5f3ff'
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
const link = { color: brand, textDecoration: 'underline' }
const buttonContainer = { textAlign: 'center' as const, margin: '0 0 24px' }
const button = { backgroundColor: brand, color: brandLight, fontSize: '15px', fontWeight: '600' as const, borderRadius: '10px', padding: '14px 32px', textDecoration: 'none', display: 'inline-block', fontFamily: fontStack }
const hint = { fontSize: '13px', color: mutedText, lineHeight: '1.6', margin: '0' }
const footer = { padding: '24px 0 32px', textAlign: 'center' as const }
const footerBrand = { fontSize: '16px', fontWeight: '700' as const, color: brand, margin: '0 0 4px', fontFamily: "'Uber Move', 'Uber Move Text', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" }
const footerText = { fontSize: '13px', color: '#475569', margin: '0 0 16px' }
const footerMuted = { fontSize: '12px', color: '#94a3b8', lineHeight: '1.6', margin: '0 0 8px' }
const copyright = { fontSize: '11px', color: '#cbd5e1', margin: '8px 0 0' }
