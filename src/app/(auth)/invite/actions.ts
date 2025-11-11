'use server'

import { z } from 'zod'

import { publicAction } from '@/lib/actions'
import { userRepository } from '@shared/repositories/user.repository'
import { authService } from '@shared/services/auth.service'

const AcceptInvitationSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

/**
 * Accepts user invitation by setting their password
 * Public action (no auth required since they're not logged in yet)
 */
export const acceptInvitation = publicAction
  .schema(AcceptInvitationSchema)
  .action(async ({ parsedInput: data }) => {
    // Find user by invitation token (using verification token field)
    const user = await userRepository.findByVerificationToken(data.token)

    if (!user) {
      throw new Error('Invalid or expired invitation token')
    }

    // Check if token is expired
    if (user.emailVerificationExpires && new Date() > user.emailVerificationExpires) {
      throw new Error('Invitation link has expired')
    }

    // Check if already activated (has password)
    if (user.passwordHash) {
      throw new Error('Account already activated')
    }

    // Hash the new password
    const passwordHash = await authService.hashPassword(data.password)

    // Update user: set password, mark email as verified, clear token
    await userRepository.setPasswordAndVerify(user.id, passwordHash)

    return {
      success: true,
      message: 'Account activated successfully',
    }
  })