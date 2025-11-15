import { Resend } from 'resend'
import type { IEmailProvider } from './email-provider.interface'
import type { EmailParams, EmailResult } from '../email.types'
import { createLogger } from '@/lib/logger'

const logger = createLogger({ module: 'email-resend' })

export class ResendEmailProvider implements IEmailProvider {
  private client: Resend | null = null
  private fromEmail: string

  constructor(apiKey?: string, fromEmail?: string) {
    this.fromEmail = fromEmail || 'noreply@example.com'

    if (apiKey) {
      this.client = new Resend(apiKey)
      logger.debug('Resend provider initialized', { fromEmail: this.fromEmail })
    } else {
      logger.warn('Resend provider initialized without API key')
    }
  }

  getName(): string {
    return 'resend'
  }

  isAvailable(): boolean {
    return this.client !== null
  }

  async sendEmail(params: EmailParams): Promise<EmailResult> {
    if (!this.client) {
      logger.error('Resend provider not configured')
      return {
        success: false,
        error: 'Email provider not configured',
        provider: 'resend',
      }
    }

    try {
      logger.debug('Sending email via Resend', {
        to: params.to,
        subject: params.subject,
      })

      const result = await this.client.emails.send({
        from: params.from || this.fromEmail,
        to: params.to,
        subject: params.subject,
        html: params.html,
        text: params.text,
      })

      // Check for Resend API errors
      if (result.error) {
        logger.error('Resend API returned error', {
          errorName: result.error.name,
          errorMessage: result.error.message,
          statusCode: result.error.statusCode,
        })
        return {
          success: false,
          error: result.error.message,
          provider: 'resend',
        }
      }

      // Verify we got a message ID
      if (!result.data?.id) {
        logger.error('No message ID returned from Resend')
        return {
          success: false,
          error: 'No message ID returned',
          provider: 'resend',
        }
      }

      logger.debug('Email sent successfully via Resend', {
        messageId: result.data.id,
      })

      return {
        success: true,
        messageId: result.data.id,
        provider: 'resend',
      }
    } catch (error) {
      logger.error('Failed to send email via Resend', {
        error: error instanceof Error ? error.message : 'Unknown error',
      })

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        provider: 'resend',
      }
    }
  }
}
