import { EmailService } from './email.service'
import { createEmailProvider } from './provider-factory'
import { sharedEnv } from '@/shared/env'
import { createLogger } from '@/lib/logger'

const logger = createLogger({ module: 'email-init' })

logger.info('Initializing email service', {
  provider: sharedEnv.emailProvider,
  fromEmail: sharedEnv.fromEmail,
  hasApiKey: !!sharedEnv.resendApiKey,
})

// Create provider and service using validated environment
const provider = createEmailProvider({
  provider: sharedEnv.emailProvider,
  resendApiKey: sharedEnv.resendApiKey,
  fromEmail: sharedEnv.fromEmail,
})

export const emailService = new EmailService(provider)

// Re-export types for consumers
export type {
  SendVerificationEmailParams,
  SendPasswordResetParams,
  SendWelcomeEmailParams,
  SendInvitationEmailParams,
  EmailProvider,
  EmailParams,
  EmailResult,
} from './email.types'
