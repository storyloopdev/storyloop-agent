'use server'

import { z } from 'zod'

import { adminAction } from '@/lib/actions'
import { decrypt } from '@shared/crypto/encryption'
import { setupService } from '@shared/services/setup.service'
import { syncService } from '@shared/services/sync.service'
import { getAdoConfiguration } from '@/lib/db/queries/settings'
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
    console.log('[testConnection] Action called:', {
      organizationId: ctx.organizationId,
      organization: data.organization,
      project: data.project,
      hasPatToken: !!data.patToken,
    })

    const config = await setupService.getConfiguration(ctx.organizationId)
    console.log('[testConnection] Existing config:', {
      hasConfig: !!config,
      organization: config?.organization,
      project: config?.project,
      hasEncryptedPAT: !!config?.pat_token_encrypted,
    })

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

    console.log('[testConnection] Testing connection...')
    const result = await setupService.testADOConnection({
      organization: data.organization,
      project: data.project,
      patToken,
    })

    console.log('[testConnection] Test result:', {
      success: result.success,
      error: result.error,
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
    console.log('[updateConnection] Action called:', {
      organizationId: ctx.organizationId,
      organization: data.organization,
      project: data.project,
      hasPatToken: !!data.patToken,
      hasMetadataFields: data.metadataFields?.length || 0,
      hasClarityEndpoint: !!data.clarityEndpoint,
    })

    const config = await setupService.getConfiguration(ctx.organizationId)
    const input = transformSetupConnectionInput(data)

    console.log('[updateConnection] Existing config:', {
      hasConfig: !!config,
      organization: config?.organization,
      project: config?.project,
      hasEncryptedPAT: !!config?.pat_token_encrypted,
    })

    const metadataFields = input.metadataFields

    if (!config && !input.patToken) {
      console.log('[updateConnection] No existing config and no PAT provided')
      throw new Error('Enter a Personal Access Token to configure Azure DevOps.')
    }

    const organizationChanged = config ? config.organization !== input.organization : false
    const projectChanged = config ? config.project !== input.project : false

    console.log('[updateConnection] Change detection:', {
      organizationChanged,
      projectChanged,
      hasNewPAT: !!input.patToken,
    })

    if ((organizationChanged || projectChanged) && !input.patToken) {
      console.log('[updateConnection] Organization/project changed but no new PAT provided')
      throw new Error('Enter a new Personal Access Token when changing organization or project.')
    }

    if (input.patToken) {
      console.log('[updateConnection] Testing new PAT token...')
      const connectionTest = await setupService.testADOConnection({
        organization: input.organization,
        project: input.project,
        patToken: input.patToken,
      })

      console.log('[updateConnection] Test result:', {
        success: connectionTest.success,
        error: connectionTest.error,
      })

      if (!connectionTest.success) {
        throw new Error(connectionTest.error || 'Failed to verify Azure DevOps connection')
      }
    }

    console.log('[updateConnection] Saving configuration...')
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

    // Mark setup complete after successful configuration
    await setupService.markSetupComplete(ctx.organizationId)

    return {
      success: true,
    }
  })

/**
 * Get ADO configuration for the current organization
 * Admin-only action
 */
export const getConfiguration = adminAction.action(async ({ ctx }) => {
  const config = await getAdoConfiguration(ctx.organizationId)
  return {
    success: true,
    config,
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

    const result = await agentManagementService.triggerAgentRun(data.type, ctx.organizationId, data.payload)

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
