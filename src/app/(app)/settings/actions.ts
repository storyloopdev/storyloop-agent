'use server'

import { UserRole } from '@prisma/client'
import { z } from 'zod'

import { adminAction } from '@/lib/actions'
import { decrypt } from '@shared/crypto/encryption'
import { userRepository } from '@shared/repositories/user.repository'
import { authService } from '@shared/services/auth.service'
import { setupService } from '@shared/services/setup.service'
import { syncService } from '@shared/services/sync.service'
import {
  SetupConnectionSchema,
  transformSetupConnectionInput,
} from '@shared/validations/setup'

/**
 * Manually triggers a sync from Azure DevOps
 * Admin-only action
 */
export const manualSync = adminAction.action(async () => {
  const result = await syncService.syncFromADO()

  if (!result.success) {
    throw new Error(result.error || 'Sync failed')
  }

  return {
    success: true,
    imported: result.imported,
    updated: result.updated,
    skipped: result.skipped,
    fetched: result.fetched,
    scope: result.scope,
    runId: result.runId,
  }
})

/**
 * Tests Azure DevOps connection without saving
 * Admin-only action
 */
export const testConnection = adminAction
  .schema(
    z.object({
      organization: z.string().min(1),
      project: z.string().min(1),
      patToken: z.union([z.string().min(1), z.literal('')]).optional(),
    })
  )
  .action(async ({ parsedInput: data }) => {
    const config = await setupService.getConfiguration()

    let patToken = data.patToken && data.patToken.length > 0 ? data.patToken : undefined

    if (!patToken) {
      if (!config?.patTokenEncrypted) {
        throw new Error('Enter your Personal Access Token to test the connection.')
      }

      const organizationChanged = config.organization !== data.organization
      const projectChanged = config.project !== data.project

      if (organizationChanged || projectChanged) {
        throw new Error('Enter a new Personal Access Token when testing a different organization or project.')
      }

      patToken = decrypt(config.patTokenEncrypted)
    }

    if (!patToken) {
      throw new Error('Personal Access Token is required to test the connection.')
    }

    const result = await setupService.testADOConnection({
      organization: data.organization,
      project: data.project,
      patToken,
    })

    if (!result.success) {
      throw new Error(result.error || 'Connection test failed')
    }

    return {
      success: true,
      message: 'Connection successful! Your credentials are valid.',
    }
  })

/**
 * Updates the Azure DevOps connection configuration
 * Tests the connection before saving
 * Admin-only action
 */
export const updateConnection = adminAction
  .schema(SetupConnectionSchema)
  .action(async ({ parsedInput: data }) => {
    const config = await setupService.getConfiguration()
    const input = transformSetupConnectionInput(data)

    const metadataFields = input.metadataFields

    if (!config && !input.patToken) {
      throw new Error('Enter a Personal Access Token to configure Azure DevOps.')
    }

    const organizationChanged = config ? config.organization !== input.organization : false
    const projectChanged = config ? config.project !== input.project : false

    if ((organizationChanged || projectChanged) && !input.patToken) {
      throw new Error('Enter a new Personal Access Token when changing organization or project.')
    }

    if (input.patToken) {
      const connectionTest = await setupService.testADOConnection({
        organization: input.organization,
        project: input.project,
        patToken: input.patToken,
      })

      if (!connectionTest.success) {
        throw new Error(connectionTest.error || 'Failed to verify Azure DevOps connection')
      }
    }

    await setupService.saveConfiguration({
      organization: input.organization,
      project: input.project,
      patToken: input.patToken,
      metadataFields,
      clarityEndpoint: input.clarityEndpoint ?? null,
      clarityDeployment: input.clarityDeployment ?? null,
      clarityApiKey: input.clarityApiKey,
      clarityRules: input.clarityRules,
      clarityEnabled: input.clarityEnabled,
    })

    if (!(await setupService.isADOConfigured())) {
      await setupService.markSetupComplete()
    }

    return {
      success: true,
    }
  })

/**
 * User creation schema for admin-created users
 */
const CreateUserSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name too long'),
  username: z
    .string()
    .min(2, 'Username must be at least 2 characters')
    .max(50, 'Username too long')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, underscores, and hyphens'),
  email: z.string().email('Invalid email address'),
  role: z.enum(['USER', 'ADMIN']),
})

/**
 * Creates a new user (admin invite system)
 * Admin-only action
 */
export const createUser = adminAction.schema(CreateUserSchema).action(async ({ parsedInput: data }) => {
  // Check if user already exists by email
  const existingEmail = await userRepository.findByEmail(data.email)
  if (existingEmail) {
    throw new Error('User with this email already exists')
  }

  // Check if username already exists
  const existingUsername = await userRepository.findByUsername(data.username)
  if (existingUsername) {
    throw new Error('User with this username already exists')
  }

  // Create user with specified role using Prisma directly (to bypass first-user auto-admin logic)
  // User is created WITHOUT a password - they'll set it via invitation link
  const { prisma } = await import('@shared/db')
  const user = await prisma.user.create({
    data: {
      username: data.username,
      email: data.email,
      name: data.name,
      passwordHash: null, // No password yet - user will set via invitation
      emailVerified: false, // Not verified until they accept invitation
      role: data.role as UserRole,
    },
  })

  // Generate invitation token (7 day expiry for invitations)
  const crypto = await import('crypto')
  const invitationToken = crypto.randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days for invitation

  // Set invitation token in database (reusing email verification token field)
  await userRepository.setEmailVerificationToken(user.id, invitationToken, expiresAt)

  // Send invitation email
  try {
    const { emailService } = await import('@shared/services/email.service')
    await emailService.sendInvitationEmail({
      to: user.email,
      name: user.name || user.username,
      inviteLink: `${process.env.NEXTAUTH_URL}/invite?token=${invitationToken}`,
    })
  } catch (emailError) {
    console.error('Failed to send invitation email:', emailError)
    // Don't fail user creation if email fails, but log it
  }

  return {
    success: true,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  }
})

/**
 * Lists all users
 * Admin-only action
 */
export const listUsers = adminAction.action(async () => {
  const users = await userRepository.findAll()

  // Remove password hashes from response
  const safeUsers = users.map(user => ({
    id: user.id,
    username: user.username,
    email: user.email,
    name: user.name,
    role: user.role,
    emailVerified: user.emailVerified,
    lastActiveAt: user.lastActiveAt,
    isActive: user.isActive,
    createdAt: user.createdAt,
  }))

  return {
    users: safeUsers,
  }
})

/**
 * Updates a user's role
 * Admin-only action
 */
const UpdateUserRoleSchema = z.object({
  userId: z.string(),
  role: z.enum(['USER', 'ADMIN']),
})

export const updateUserRole = adminAction
  .schema(UpdateUserRoleSchema)
  .action(async ({ parsedInput: data }) => {
    const user = await userRepository.updateRole(data.userId, data.role as UserRole)

    return {
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    }
  })

/**
 * Deletes a user
 * Admin-only action with safety checks
 */
const DeleteUserSchema = z.object({
  userId: z.string(),
})

export const deleteUser = adminAction
  .schema(DeleteUserSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Safety check: Prevent self-deletion
    if (data.userId === ctx.userId) {
      throw new Error('You cannot delete your own account')
    }

    // Check if user exists
    const userToDelete = await userRepository.findById(data.userId)
    if (!userToDelete) {
      throw new Error('User not found')
    }

    // Safety check: Prevent deletion of last admin
    if (userToDelete.role === 'ADMIN') {
      const allUsers = await userRepository.findAll()
      const adminCount = allUsers.filter(u => u.role === 'ADMIN').length
      if (adminCount === 1) {
        throw new Error('Cannot delete the last admin user')
      }
    }

    // Delete the user
    await userRepository.delete(data.userId)

    return {
      success: true,
      message: 'User deleted successfully',
    }
  })

// ========== AGENT MANAGEMENT ACTIONS ==========

/**
 * Toggle agent enabled/disabled status
 * Admin-only action
 */
const ToggleAgentEnabledSchema = z.object({
  type: z.enum(['CLARITY_SUGGESTION', 'ADO_SYNC', 'CONSENSUS_EVALUATION']),
  enabled: z.boolean(),
})

export const toggleAgentEnabled = adminAction
  .schema(ToggleAgentEnabledSchema)
  .action(async ({ parsedInput: data }) => {
    const { agentManagementService } = await import('@shared/services/agent-management.service')

    const result = data.enabled
      ? await agentManagementService.enableAgentType(data.type)
      : await agentManagementService.disableAgentType(data.type)

    return result
  })

/**
 * Trigger a manual agent run (enqueue job)
 * Admin-only action
 */
const TriggerAgentRunSchema = z.object({
  type: z.enum(['CLARITY_SUGGESTION', 'ADO_SYNC', 'CONSENSUS_EVALUATION']),
  payload: z.record(z.string(), z.unknown()).optional(),
})

export const triggerAgentRun = adminAction
  .schema(TriggerAgentRunSchema)
  .action(async ({ parsedInput: data }) => {
    const { agentManagementService } = await import('@shared/services/agent-management.service')

    const result = await agentManagementService.triggerAgentRun(data.type, data.payload)

    return result
  })

/**
 * Retry all failed jobs for an agent type
 * Admin-only action
 */
const RetryFailedJobsSchema = z.object({
  type: z.enum(['CLARITY_SUGGESTION', 'ADO_SYNC', 'CONSENSUS_EVALUATION']),
})

export const retryFailedJobs = adminAction
  .schema(RetryFailedJobsSchema)
  .action(async ({ parsedInput: data }) => {
    const { agentManagementService } = await import('@shared/services/agent-management.service')

    const result = await agentManagementService.retryFailedJobs(data.type)

    return result
  })

/**
 * Purge completed jobs for an agent type
 * Admin-only action with confirmation required
 */
const PurgeCompletedJobsSchema = z.object({
  type: z.enum(['CLARITY_SUGGESTION', 'ADO_SYNC', 'CONSENSUS_EVALUATION']),
})

export const purgeCompletedJobs = adminAction
  .schema(PurgeCompletedJobsSchema)
  .action(async ({ parsedInput: data }) => {
    const { agentManagementService } = await import('@shared/services/agent-management.service')

    const result = await agentManagementService.purgeCompletedJobs(data.type)

    return result
  })
