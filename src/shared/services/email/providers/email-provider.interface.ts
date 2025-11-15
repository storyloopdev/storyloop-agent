import type { EmailParams, EmailResult } from '../email.types'

/**
 * Email provider interface
 * All email providers must implement this interface
 */
export interface IEmailProvider {
  /**
   * Send an email
   */
  sendEmail(params: EmailParams): Promise<EmailResult>

  /**
   * Get provider name for logging
   */
  getName(): string

  /**
   * Check if provider is available/configured
   */
  isAvailable(): boolean
}
