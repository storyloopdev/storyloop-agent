import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)
const fromEmail = process.env.FROM_EMAIL || 'noreply@example.com'

interface SendEmailVerificationParams {
  to: string
  name: string
  verificationUrl: string
}

interface SendPasswordResetParams {
  to: string
  name: string
  resetUrl: string
}

interface SendWelcomeEmailParams {
  to: string
  name: string
  username: string
  temporaryPassword: string
}

interface SendInvitationEmailParams {
  to: string
  name: string
  inviteLink: string
}

/**
 * Email service for sending transactional emails via Resend
 */
export class EmailService {
  /**
   * Send email verification link to user
   */
  async sendVerificationEmail({ to, name, verificationUrl }: SendEmailVerificationParams): Promise<void> {
    try {
      await resend.emails.send({
        from: fromEmail,
        to,
        subject: 'Verify your email address',
        html: this.getVerificationEmailHtml(name, verificationUrl),
      })
    } catch (error) {
      console.error('Failed to send verification email:', error)
      throw new Error('Failed to send verification email')
    }
  }

  /**
   * Send password reset link to user
   */
  async sendPasswordResetEmail({ to, name, resetUrl }: SendPasswordResetParams): Promise<void> {
    try {
      await resend.emails.send({
        from: fromEmail,
        to,
        subject: 'Reset your password',
        html: this.getPasswordResetEmailHtml(name, resetUrl),
      })
    } catch (error) {
      console.error('Failed to send password reset email:', error)
      throw new Error('Failed to send password reset email')
    }
  }

  /**
   * Send welcome email with temporary password to newly created user
   */
  async sendWelcomeEmail({ to, name, username, temporaryPassword }: SendWelcomeEmailParams): Promise<void> {
    try {
      await resend.emails.send({
        from: fromEmail,
        to,
        subject: 'Welcome to adno - Your account is ready',
        html: this.getWelcomeEmailHtml(name, username, temporaryPassword),
      })
    } catch (error) {
      console.error('Failed to send welcome email:', error)
      throw new Error('Failed to send welcome email')
    }
  }

  /**
   * Send invitation email to newly created user
   */
  async sendInvitationEmail({ to, name, inviteLink }: SendInvitationEmailParams): Promise<void> {
    try {
      await resend.emails.send({
        from: fromEmail,
        to,
        subject: 'You have been invited to join adno',
        html: this.getInvitationEmailHtml(name, inviteLink),
      })
    } catch (error) {
      console.error('Failed to send invitation email:', error)
      throw new Error('Failed to send invitation email')
    }
  }

  /**
   * HTML template for email verification
   */
  private getVerificationEmailHtml(name: string, verificationUrl: string): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
            .container { background: #ffffff; border-radius: 8px; padding: 40px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
            .button { display: inline-block; padding: 12px 24px; background: #18181b; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
            .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e5e5; font-size: 14px; color: #737373; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Verify your email address</h1>
            <p>Hi ${name},</p>
            <p>Thank you for signing up! Please verify your email address by clicking the button below:</p>
            <a href="${verificationUrl}" class="button">Verify Email Address</a>
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #737373;">${verificationUrl}</p>
            <div class="footer">
              <p>This link will expire in 24 hours. If you didn't create an account, you can safely ignore this email.</p>
            </div>
          </div>
        </body>
      </html>
    `
  }

  /**
   * HTML template for password reset
   */
  private getPasswordResetEmailHtml(name: string, resetUrl: string): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
            .container { background: #ffffff; border-radius: 8px; padding: 40px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
            .button { display: inline-block; padding: 12px 24px; background: #18181b; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
            .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e5e5; font-size: 14px; color: #737373; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Reset your password</h1>
            <p>Hi ${name},</p>
            <p>We received a request to reset your password. Click the button below to choose a new password:</p>
            <a href="${resetUrl}" class="button">Reset Password</a>
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #737373;">${resetUrl}</p>
            <div class="footer">
              <p>This link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.</p>
            </div>
          </div>
        </body>
      </html>
    `
  }

  /**
   * HTML template for welcome email with temporary password
   */
  private getWelcomeEmailHtml(name: string, username: string, temporaryPassword: string): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
            .container { background: #ffffff; border-radius: 8px; padding: 40px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
            .credentials { background: #f5f5f5; border-radius: 6px; padding: 20px; margin: 20px 0; font-family: monospace; }
            .label { font-weight: 600; color: #737373; font-size: 14px; }
            .value { font-size: 16px; margin-top: 5px; }
            .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; }
            .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e5e5; font-size: 14px; color: #737373; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Welcome to adno!</h1>
            <p>Hi ${name},</p>
            <p>Your account has been created by an administrator. Here are your login credentials:</p>
            <div class="credentials">
              <div style="margin-bottom: 15px;">
                <div class="label">Username</div>
                <div class="value">${username}</div>
              </div>
              <div>
                <div class="label">Temporary Password</div>
                <div class="value">${temporaryPassword}</div>
              </div>
            </div>
            <div class="warning">
              <strong>⚠️ Important:</strong> This is a temporary password. Please change it immediately after your first login for security.
            </div>
            <p>You can log in at: <a href="${process.env.NEXTAUTH_URL}">${process.env.NEXTAUTH_URL}/login</a></p>
            <div class="footer">
              <p>If you have any questions, please contact your administrator.</p>
            </div>
          </div>
        </body>
      </html>
    `
  }

  /**
   * HTML template for invitation email
   */
  private getInvitationEmailHtml(name: string, inviteLink: string): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
            .container { background: #ffffff; border-radius: 8px; padding: 40px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
            .button { display: inline-block; padding: 12px 24px; background: #18181b; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
            .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e5e5; font-size: 14px; color: #737373; }
            .info-box { background: #f0f9ff; border-left: 4px solid #0284c7; padding: 15px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>You're invited to join adno!</h1>
            <p>Hi ${name},</p>
            <p>An administrator has created an account for you in the adno workspace. Click the button below to set your password and activate your account:</p>
            <a href="${inviteLink}" class="button">Set Password & Activate Account</a>
            <div class="info-box">
              <strong>What happens next?</strong>
              <ul style="margin: 10px 0 0 0; padding-left: 20px;">
                <li>Click the link above to set your password</li>
                <li>Choose a secure password (minimum 8 characters)</li>
                <li>Your account will be activated immediately</li>
                <li>You can then log in and start using adno</li>
              </ul>
            </div>
            <p>Or copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: #737373; font-size: 14px;">${inviteLink}</p>
            <div class="footer">
              <p><strong>Note:</strong> This invitation link will expire in 7 days. If you didn't expect this invitation, you can safely ignore this email.</p>
              <p>If you have any questions, please contact your administrator.</p>
            </div>
          </div>
        </body>
      </html>
    `
  }
}

// Singleton instance
export const emailService = new EmailService()
