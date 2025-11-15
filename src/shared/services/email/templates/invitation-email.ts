export function getInvitationEmailHtml(name: string, inviteLink: string): string {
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
