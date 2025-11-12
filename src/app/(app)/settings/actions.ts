'use server'

import { z } from 'zod'

import { adminAction } from '@/lib/actions'
import { createAdminClient } from '@/lib/supabase/server'
import { decrypt } from '@shared/crypto/encryption'
import {
  findUserByEmail,
  findUserByUsername,
  findUserById,
  getUserRole,
  listUsers as listUsersQuery,
  updateUserRole as updateUserRoleQuery,
  deleteUser as deleteUserQuery,
} from '@/lib/db/queries/users'
import { setupService } from '@shared/services/setup.service'
import { syncService } from '@shared/services/sync.service'
import {
  SetupConnectionSchema,
  transformSetupConnectionInput,
} from '@shared/validations/setup'

type UserRole = 'USER' | 'ADMIN'

/**
 * Manually triggers a sync from Azure DevOps
 * Admin-only action
 */
export const manualSync = adminAction.action(async ({ ctx }) => {
  const result = await syncService.syncFromADO(ctx.organizationId)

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
  .action(async ({ parsedInput: data, ctx }) => {
    const config = await setupService.getConfiguration(ctx.organizationId)

    let patToken = data.patToken && data.patToken.length > 0 ? data.patToken : undefined

    if (!patToken) {
      if (!config?.pat_token_encrypted) {
        throw new Error('Enter your Personal Access Token to test the connection.')
      }

      const organizationChanged = config.organization !== data.organization
      const projectChanged = config.project !== data.project

      if (organizationChanged || projectChanged) {
        throw new Error('Enter a new Personal Access Token when testing a different organization or project.')
      }

      patToken = decrypt(config.pat_token_encrypted)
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
  .action(async ({ parsedInput: data, ctx }) => {
    const config = await setupService.getConfiguration(ctx.organizationId)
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

    await setupService.saveConfiguration(ctx.organizationId, {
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

    if (!(await setupService.isADOConfigured(ctx.organizationId))) {
      await setupService.markSetupComplete(ctx.organizationId)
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
 * Creates a new user (Supabase invitation system)
 * Admin-only action
 * Creates user in Supabase Auth and sends invitation email automatically
 */
export const createUser = adminAction.schema(CreateUserSchema).action(async ({ parsedInput: data }) => {
  // Check if user already exists by email
  const existingEmail = await findUserByEmail(data.email)
  if (existingEmail) {
    throw new Error('User with this email already exists')
  }

  // Check if username already exists
  const existingUsername = await findUserByUsername(data.username)
  if (existingUsername) {
    throw new Error('User with this username already exists')
  }

  // Generate a temporary password for Supabase user creation
  const crypto = await import('crypto')
  const tempPassword = crypto.randomBytes(16).toString('hex')

  // Create user in Supabase Auth using Admin API
  const supabase = createAdminClient()
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: data.email,
    password: tempPassword,
    email_confirm: false, // Require email confirmation (sends invitation)
    user_metadata: {
      name: data.name,
      username: data.username,
      role: data.role,
    },
  })

  if (authError || !authData.user) {
    console.error('Supabase user creation error:', authError)
    throw new Error(authError?.message || 'Failed to create user in Supabase')
  }

  return {
    success: true,
    message: 'User created successfully. They will receive an invitation email from Supabase to set their password.',
    user: {
      id: authData.user.id,
      username: data.username,
      email: data.email,
      name: data.name,
      role: data.role,
    },
  }
})

/**
 * Lists all users
 * Admin-only action
 */
export const listUsers = adminAction.action(async () => {
  const users = await listUsersQuery()

  // Return sanitized user data
  const safeUsers = users.map(user => {
    const metadata = user.user_metadata as { name?: string; username?: string; role?: 'USER' | 'ADMIN' }
    return {
      id: user.id,
      username: metadata?.username || '',
      email: user.email || '',
      name: metadata?.name || '',
      role: getUserRole(user),
      lastActiveAt: user.last_sign_in_at,
      isActive: true, // Supabase doesn't have an isActive field
      createdAt: user.created_at,
    }
  })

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
    const user = await updateUserRoleQuery(data.userId, data.role as UserRole)
    const metadata = user.user_metadata as { name?: string; username?: string; role?: 'USER' | 'ADMIN' }

    return {
      success: true,
      user: {
        id: user.id,
        email: user.email || '',
        name: metadata?.name || '',
        role: getUserRole(user),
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
    const userToDelete = await findUserById(data.userId)
    if (!userToDelete) {
      throw new Error('User not found')
    }

    // Safety check: Prevent deletion of last admin
    if (getUserRole(userToDelete) === 'ADMIN') {
      const allUsers = await listUsersQuery()
      const adminCount = allUsers.filter(u => getUserRole(u) === 'ADMIN').length
      if (adminCount === 1) {
        throw new Error('Cannot delete the last admin user')
      }
    }

    // Delete the user
    await deleteUserQuery(data.userId)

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
  .action(async ({ parsedInput: data, ctx }) => {
    const { agentManagementService } = await import('@shared/services/agent-management.service')

    const result = await agentManagementService.triggerAgentRun(data.type, data.payload, ctx.organizationId)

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
