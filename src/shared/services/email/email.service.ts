import type { IEmailProvider } from './providers/email-provider.interface'
import type { SendInvitationEmailParams } from './email.types'
import { getInvitationEmailHtml } from './templates'
import { createLogger } from '@/lib/logger'

const logger = createLogger({ module: 'email-service' })

export class EmailService {
  private provider: IEmailProvider

  constructor(provider: IEmailProvider) {
    this.provider = provider
    logger.info('EmailService initialized', { provider: provider.getName() })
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
