import type { IEmailProvider } from './providers/email-provider.interface'
import type {
  SendVerificationEmailParams,
  SendPasswordResetParams,
  SendWelcomeEmailParams,
  SendInvitationEmailParams,
} from './email.types'
import {
  getVerificationEmailHtml,
  getPasswordResetEmailHtml,
  getWelcomeEmailHtml,
  getInvitationEmailHtml,
} from './templates'
import { createLogger } from '@/lib/logger'

const logger = createLogger({ module: 'email-service' })

export class EmailService {
  private provider: IEmailProvider

  constructor(provider: IEmailProvider) {
    this.provider = provider
    logger.info('EmailService initialized', { provider: provider.getName() })
  }

  async sendVerificationEmail(params: SendVerificationEmailParams): Promise<void> {
    const result = await this.provider.sendEmail({
      to: params.to,
      subject: 'Verify your email address',
      html: getVerificationEmailHtml(params.name, params.verificationUrl),
    })

    if (!result.success) {
      logger.error('Failed to send verification email', { error: result.error, to: params.to })
      throw new Error(result.error || 'Failed to send verification email')
    }
  }

  async sendPasswordResetEmail(params: SendPasswordResetParams): Promise<void> {
    const result = await this.provider.sendEmail({
      to: params.to,
      subject: 'Reset your password',
      html: getPasswordResetEmailHtml(params.name, params.resetUrl),
    })

    if (!result.success) {
      logger.error('Failed to send password reset email', { error: result.error, to: params.to })
      throw new Error(result.error || 'Failed to send password reset email')
    }
  }

  async sendWelcomeEmail(params: SendWelcomeEmailParams): Promise<void> {
    const result = await this.provider.sendEmail({
      to: params.to,
      subject: 'Welcome to adno - Your account is ready',
      html: getWelcomeEmailHtml(params.name, params.username, params.temporaryPassword),
    })

    if (!result.success) {
      logger.error('Failed to send welcome email', { error: result.error, to: params.to })
      throw new Error(result.error || 'Failed to send welcome email')
    }
  }

  async sendInvitationEmail(params: SendInvitationEmailParams): Promise<void> {
    const result = await this.provider.sendEmail({
      to: params.to,
      subject: 'You have been invited to join adno',
      html: getInvitationEmailHtml(params.name, params.inviteLink),
    })

    if (!result.success) {
      logger.error('Failed to send invitation email', { error: result.error, to: params.to })
      throw new Error(result.error || 'Failed to send invitation email')
    }
  }
}
