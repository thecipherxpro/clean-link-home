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
import { UserCheck } from 'npm:lucide-react@0.462.0'

interface SignupEmailProps {
  siteName: string
  siteUrl: string
  recipient: string
  confirmationUrl: string
}

const LOGO_URL = 'https://rgxgmhnwfbhsvthdwtqt.supabase.co/storage/v1/object/public/email-assets/clinlix-logo.png'

export const SignupEmail = ({
  siteName,
  siteUrl,
  recipient,
  confirmationUrl,
}: SignupEmailProps) => (
  <Html lang="en" dir="ltr">
    <Head>
      <style>{`
        @import url('https://fonts.cdnfonts.com/css/uber-move-text');
        @import url('https://fonts.cdnfonts.com/css/uber-move');
      `}</style>
    </Head>
    <Preview>Confirm your email for Clinlix</Preview>
    <Body style={main}>
      <Section style={topBar} />
      <Container style={container}>
        <Section style={header}>
          <Img src={LOGO_URL} alt="Clinlix" width="110" height="auto" style={logo} />
        </Section>
        <Hr style={divider} />
        <Section style={contentCard}>
          <Section style={iconRow}>
            <UserCheck size={20} color={brand} strokeWidth={2} />
          </Section>
          <Heading style={h1}>Welcome to Clinlix</Heading>
          <Text style={textBody}>
            Thanks for signing up. Confirm your email address (
            <Link href={`mailto:${recipient}`} style={link}>{recipient}</Link>
            ) to get started with your account.
          </Text>
          <Section style={buttonContainer}>
            <Button style={button} href={confirmationUrl}>
              Verify Email
            </Button>
          </Section>
          <Text style={hint}>
            This link will expire in 24 hours. If the button doesn't work, copy and paste the link below into your browser.
          </Text>
        </Section>
        <Hr style={divider} />
        <Section style={footer}>
          <Text style={footerBrand}>Clinlix</Text>
          <Text style={footerText}>Professional home cleaning, on your terms.</Text>
          <Text style={footerMuted}>
            You're receiving this because you signed up at{' '}
            <Link href={siteUrl} style={footerLink}>clinlix.com</Link>.
            If you didn't create an account, you can safely ignore this email.
          </Text>
          <Text style={copyright}>© {new Date().getFullYear()} Clinlix. All rights reserved.</Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export default SignupEmail

const brand = '#0f172a'
const brandLight = '#f5f3ff'
const mutedText = '#64748b'
const headingFont = "'Uber Move', 'Uber Move Text', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"
const bodyFont = "'Uber Move Text', 'Uber Move', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"

const main = { backgroundColor: '#ffffff', fontFamily: bodyFont }
const topBar = { backgroundColor: brand, height: '4px', width: '100%' }
const container = { maxWidth: '480px', margin: '0 auto', padding: '0 24px' }
const header = { padding: '28px 0 16px', textAlign: 'center' as const }
const logo = { margin: '0 auto' }
const divider = { borderColor: '#e2e8f0', margin: '0' }
const contentCard = { padding: '32px 0' }
const iconRow = { marginBottom: '12px' }
const h1 = { fontSize: '26px', fontWeight: '700' as const, color: brand, margin: '0 0 16px', lineHeight: '1.2', letterSpacing: '-0.3px', fontFamily: headingFont }
const textBody = { fontSize: '15px', color: '#334155', lineHeight: '1.7', margin: '0 0 24px', fontWeight: '400' as const, fontFamily: bodyFont }
const link = { color: brand, textDecoration: 'underline', fontWeight: '500' as const }
const buttonContainer = { textAlign: 'center' as const, margin: '0 0 24px' }
const button = { backgroundColor: brand, color: brandLight, fontSize: '15px', fontWeight: '500' as const, borderRadius: '10px', padding: '14px 32px', textDecoration: 'none', display: 'inline-block', fontFamily: bodyFont, letterSpacing: '0.2px' }
const hint = { fontSize: '13px', color: mutedText, lineHeight: '1.6', margin: '0', fontFamily: bodyFont }
const footer = { padding: '24px 0 32px', textAlign: 'center' as const }
const footerBrand = { fontSize: '16px', fontWeight: '700' as const, color: brand, margin: '0 0 4px', fontFamily: headingFont, letterSpacing: '-0.2px' }
const footerText = { fontSize: '13px', color: '#475569', margin: '0 0 16px', fontFamily: bodyFont }
const footerMuted = { fontSize: '12px', color: '#94a3b8', lineHeight: '1.6', margin: '0 0 8px', fontFamily: bodyFont }
const footerLink = { color: '#94a3b8', textDecoration: 'underline' }
const copyright = { fontSize: '11px', color: '#cbd5e1', margin: '8px 0 0', fontFamily: bodyFont }
