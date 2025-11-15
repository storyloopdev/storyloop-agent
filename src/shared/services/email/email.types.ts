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

export interface SendInvitationEmailParams {
  to: string
  name: string
  inviteLink: string
}
