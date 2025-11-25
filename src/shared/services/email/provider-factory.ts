import type { IEmailProvider } from './providers/email-provider.interface'
import { ResendEmailProvider } from './providers/resend.provider'
import { ConsoleEmailProvider } from './providers/console.provider'
import type { EmailProvider } from './email.types'
import { createLogger } from '@/lib/logger'

const logger = createLogger({ module: 'email-factory' })

export interface EmailProviderConfig {
  provider: EmailProvider
  resendApiKey?: string
  fromEmail?: string
}

export function createEmailProvider(config: EmailProviderConfig): IEmailProvider {
  logger.debug('Creating email provider', { provider: config.provider })

  switch (config.provider) {
    case 'resend': {
      const provider = new ResendEmailProvider(config.resendApiKey, config.fromEmail)
      if (!provider.isAvailable()) {
        logger.warn('Resend provider not available (missing API key), falling back to console')
        return new ConsoleEmailProvider()
      }
      return provider
    }

    case 'console':
      return new ConsoleEmailProvider()

    default: {
      const exhaustiveCheck: never = config.provider
      logger.warn('Unknown email provider, falling back to console', {
        provider: exhaustiveCheck,
      })
      return new ConsoleEmailProvider()
    }
  }
}
