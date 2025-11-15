/**
 * Email service types and interfaces
 */

export type EmailProvider = 'resend' | 'sendgrid' | 'postmark' | 'console'

export interface EmailParams {
  to: string | string[]
  from?: string
  subject: string
  html: string
  text?: string
}

export interface EmailResult {
  success: boolean
  messageId?: string
  error?: string
  provider: EmailProvider
}

export interface SendVerificationEmailParams {
  to: string
  name: string
  verificationUrl: string
}

export interface SendPasswordResetParams {
  to: string
  name: string
  resetUrl: string
}

export interface SendWelcomeEmailParams {
  to: string
  name: string
  username: string
  temporaryPassword: string
}

export interface SendInvitationEmailParams {
  to: string
  name: string
  inviteLink: string
}
