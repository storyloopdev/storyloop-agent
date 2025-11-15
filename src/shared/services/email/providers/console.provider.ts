import type { IEmailProvider } from './email-provider.interface'
import type { EmailParams, EmailResult } from '../email.types'
import { createLogger } from '@/lib/logger'

const logger = createLogger({ module: 'email-console' })

/**
 * Console email provider for development
 * Logs emails to console instead of sending them
 */
export class ConsoleEmailProvider implements IEmailProvider {
  getName(): string {
    return 'console'
  }

  isAvailable(): boolean {
    return true
  }

  async sendEmail(params: EmailParams): Promise<EmailResult> {
    logger.info('Email would be sent (console mode)', {
      to: params.to,
      subject: params.subject,
      from: params.from,
    })

    console.log('\n┌─────────────────────────────────────────┐')
    console.log('│  📧 Email (Console Mode - Not Sent)     │')
    console.log('└─────────────────────────────────────────┘')
    console.log(`To: ${Array.isArray(params.to) ? params.to.join(', ') : params.to}`)
    console.log(`From: ${params.from || 'default'}`)
    console.log(`Subject: ${params.subject}`)
    console.log('─────────────────────────────────────────')
    console.log(params.html.substring(0, 500) + '...')
    console.log('─────────────────────────────────────────\n')

    return {
      success: true,
      messageId: `console-${Date.now()}`,
      provider: 'console',
    }
  }
}
