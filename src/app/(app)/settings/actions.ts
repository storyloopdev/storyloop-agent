'use server'

import { z } from 'zod'

import { adminAction, authActionWithWorkspace } from '@/lib/actions'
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
  const result = await syncService.fetchFromADO(ctx.workspaceId)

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
    const config = await setupService.getConfiguration(ctx.workspaceId)

    let patToken = data.patToken && data.patToken.length > 0 ? data.patToken : undefined

    if (!patToken) {
      if (!config?.pat_token_encrypted) {
        throw new Error('Enter your Personal Access Token to test the connection.')
      }

      const adoOrgChanged = config.organization !== data.organization
      const projectChanged = config.project !== data.project

      if (adoOrgChanged || projectChanged) {
        throw new Error('Enter a new Personal Access Token when testing a different Azure DevOps organization or project.')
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
 * Admin-only action (for settings page)
 */
export const updateConnection = adminAction
  .schema(SetupConnectionSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    const config = await setupService.getConfiguration(ctx.workspaceId)
    const input = transformSetupConnectionInput(data)
    const metadataFields = input.metadataFields

    if (!config && !input.patToken) {
      throw new Error('Enter a Personal Access Token to configure Azure DevOps.')
    }

    const adoOrgChanged = config ? config.organization !== input.organization : false
    const projectChanged = config ? config.project !== input.project : false

    if ((adoOrgChanged || projectChanged) && !input.patToken) {
      throw new Error('Enter a new Personal Access Token when changing Azure DevOps organization or project.')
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

    await setupService.saveConfiguration(ctx.workspaceId, {
      organization: input.organization,
      project: input.project,
      patToken: input.patToken,
      metadataFields,
      suggestionEndpoint: input.suggestionEndpoint ?? null,
      suggestionDeployment: input.suggestionDeployment ?? null,
      suggestionApiKey: input.suggestionApiKey,
      suggestionEnabled: input.suggestionEnabled,
    })

    // Mark setup complete after successful configuration
    await setupService.markSetupComplete(ctx.workspaceId)

    return {
      success: true,
    }
  })

/**
 * Updates connection during onboarding (no admin role required)
 * Used by onboarding wizard - requires workspace context but not admin permissions
 */
export const updateConnectionOnboarding = authActionWithWorkspace
  .schema(SetupConnectionSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    const config = await setupService.getConfiguration(ctx.workspaceId)
    const input = transformSetupConnectionInput(data)
    const metadataFields = input.metadataFields

    if (!config && !input.patToken) {
      throw new Error('Enter a Personal Access Token to configure Azure DevOps.')
    }

    const adoOrgChanged = config ? config.organization !== input.organization : false
    const projectChanged = config ? config.project !== input.project : false

    if ((adoOrgChanged || projectChanged) && !input.patToken) {
      throw new Error('Enter a new Personal Access Token when changing Azure DevOps organization or project.')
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

    await setupService.saveConfiguration(ctx.workspaceId, {
      organization: input.organization,
      project: input.project,
      patToken: input.patToken,
      metadataFields,
      suggestionEndpoint: input.suggestionEndpoint ?? null,
      suggestionDeployment: input.suggestionDeployment ?? null,
      suggestionApiKey: input.suggestionApiKey,
      suggestionEnabled: input.suggestionEnabled,
    })

    // Mark setup complete after successful configuration
    await setupService.markSetupComplete(ctx.workspaceId)

    return {
      success: true,
    }
  })

/**
 * Get ADO configuration for the current workspace
 * Admin-only action
 */
export const getConfiguration = adminAction.action(async ({ ctx }) => {
  const config = await getAdoConfiguration(ctx.workspaceId)
  return {
    success: true,
    config,
  }
})

/**
 * Get ADO configuration for onboarding flow
 * Uses authActionWithWorkspace to allow non-admin users during onboarding
 */
export const getConfigurationOnboarding = authActionWithWorkspace.action(async ({ ctx }) => {
  const config = await getAdoConfiguration(ctx.workspaceId)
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
  type: z.enum(['SUGGESTION', 'FETCHER', 'APPLY']),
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
  type: z.enum(['SUGGESTION', 'FETCHER', 'APPLY']),
  payload: z.record(z.string(), z.unknown()).optional(),
})

export const triggerAgentRun = adminAction
  .schema(TriggerAgentRunSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    const { agentManagementService } = await import('@shared/services/agent-management.service')

    const result = await agentManagementService.triggerAgentRun(data.type, ctx.workspaceId, data.payload)

    return result
  })

/**
 * Retry all failed jobs for an agent type
 * Admin-only action
 */
const RetryFailedJobsSchema = z.object({
  type: z.enum(['SUGGESTION', 'FETCHER', 'APPLY']),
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
  type: z.enum(['SUGGESTION', 'FETCHER', 'APPLY']),
})

export const purgeCompletedJobs = adminAction
  .schema(PurgeCompletedJobsSchema)
  .action(async ({ parsedInput: data }) => {
    const { agentManagementService } = await import('@shared/services/agent-management.service')

    const result = await agentManagementService.purgeCompletedJobs(data.type)

    return result
  })

// ========== AZURE OPENAI CONFIGURATION ACTIONS ==========

/**
 * Azure OpenAI error response structure
 */
interface AzureOpenAIErrorResponse {
  error?: {
    code?: string
    message?: string
    type?: string
    param?: string
    innererror?: {
      code?: string
      message?: string
    }
  }
}

/**
 * Parses Azure OpenAI error response and returns user-friendly message
 */
function parseAzureOpenAIError(status: number, responseText: string, deployment: string): string {
  // Try to parse JSON error response
  let errorData: AzureOpenAIErrorResponse | null = null
  try {
    errorData = JSON.parse(responseText)
  } catch {
    // Not JSON, use status-based messages
  }

  const errorCode = errorData?.error?.code?.toLowerCase() || ''
  const innerCode = errorData?.error?.innererror?.code?.toLowerCase() || ''

  // Map status codes and error codes to user-friendly messages
  switch (status) {
    case 401:
      return 'Invalid API key. Please check your Azure OpenAI API key and try again.'
    case 403:
      return 'Access denied. Your API key may lack permissions for this resource or deployment.'
    case 404:
      if (errorCode.includes('deploymentnotfound') || innerCode.includes('deploymentnotfound')) {
        return `Deployment "${deployment}" not found. Verify the deployment name matches your Azure OpenAI resource.`
      }
      if (errorCode.includes('resourcenotfound') || innerCode.includes('resourcenotfound')) {
        return 'Azure OpenAI resource not found. Check your endpoint URL is correct.'
      }
      return `Resource not found. Check your endpoint URL and deployment name "${deployment}".`
    case 429:
      return 'Rate limit exceeded. Please wait a moment and try again.'
    case 500:
    case 502:
    case 503:
    case 504:
      return 'Azure OpenAI service is temporarily unavailable. Please try again later.'
    default:
      // Include error message from response if available
      if (errorData?.error?.message) {
        return `Azure OpenAI error: ${errorData.error.message}`
      }
      return `Azure OpenAI request failed with status ${status}. Please check your configuration.`
  }
}

/**
 * Tests Azure OpenAI connection and returns result
 * Shared logic for both admin and onboarding flows
 */
async function testAzureOpenAIConnectionInternal(
  endpoint: string,
  deployment: string,
  apiKey: string
): Promise<{ success: true; message: string } | { success: false; error: string }> {
  const testPayload = {
    messages: [
      { role: 'system', content: 'You are a helpful assistant.' },
      { role: 'user', content: 'Say "ok".' },
    ],
    max_tokens: 5,
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10000)

  try {
    const response = await fetch(
      `${endpoint}/openai/deployments/${deployment}/chat/completions?api-version=2024-08-01-preview`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': apiKey,
        },
        body: JSON.stringify(testPayload),
        signal: controller.signal,
      }
    )

    if (!response.ok) {
      const responseText = await response.text().catch(() => '')
      const errorMessage = parseAzureOpenAIError(response.status, responseText, deployment)
      return { success: false, error: errorMessage }
    }

    return {
      success: true,
      message: 'Connection successful! Your Azure OpenAI credentials are valid.',
    }
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        return {
          success: false,
          error: 'Connection timed out. The endpoint may be unreachable or responding slowly.',
        }
      }
      // Network errors (DNS failure, connection refused, etc.)
      if (error.message.includes('fetch') || error.message.includes('network') || error.message.includes('ENOTFOUND') || error.message.includes('ECONNREFUSED')) {
        return {
          success: false,
          error: 'Unable to reach Azure OpenAI endpoint. Check the URL and your network connection.',
        }
      }
    }
    return {
      success: false,
      error: 'Connection test failed. Please verify your Azure OpenAI configuration.',
    }
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * Tests Azure OpenAI connection without saving
 * Admin-only action
 */
export const testOpenAIConnection = adminAction
  .schema(
    z.object({
      endpoint: z.string().url(),
      deployment: z.string().min(1),
      apiKey: z.union([z.string().min(1), z.literal('')]).optional(),
    })
  )
  .action(async ({ parsedInput: data, ctx }) => {
    const config = await setupService.getConfiguration(ctx.workspaceId)

    let apiKey = data.apiKey && data.apiKey.length > 0 ? data.apiKey : undefined

    if (!apiKey) {
      if (!config?.suggestion_api_key_encrypted) {
        throw new Error('Enter your API key to test the connection.')
      }

      const endpointChanged = config.suggestion_endpoint !== data.endpoint
      const deploymentChanged = config.suggestion_deployment !== data.deployment

      if (endpointChanged || deploymentChanged) {
        throw new Error('Enter a new API key when testing a different endpoint or deployment.')
      }

      apiKey = decrypt(config.suggestion_api_key_encrypted)
    }

    if (!apiKey) {
      throw new Error('API key is required to test the connection.')
    }

    const result = await testAzureOpenAIConnectionInternal(data.endpoint, data.deployment, apiKey)

    if (!result.success) {
      throw new Error(result.error)
    }

    return result
  })

/**
 * Updates the Azure OpenAI configuration
 * Admin-only action
 */
export const updateOpenAIConnection = adminAction
  .schema(
    z.object({
      endpoint: z.string().url(),
      deployment: z.string().min(1),
      apiKey: z.union([z.string().min(1), z.literal('')]).optional(),
    })
  )
  .action(async ({ parsedInput: data, ctx }) => {
    const config = await setupService.getConfiguration(ctx.workspaceId)

    if (!config) {
      throw new Error('Azure DevOps must be configured before setting up Azure OpenAI.')
    }

    const endpointChanged = config.suggestion_endpoint !== data.endpoint
    const deploymentChanged = config.suggestion_deployment !== data.deployment
    const hasNewApiKey = !!data.apiKey && data.apiKey.length > 0

    if ((endpointChanged || deploymentChanged) && !hasNewApiKey && !config.suggestion_api_key_encrypted) {
      throw new Error('Enter your API key when configuring a new endpoint or deployment.')
    }

    // Test connection if new credentials provided
    if (hasNewApiKey && data.apiKey) {
      const result = await testAzureOpenAIConnectionInternal(data.endpoint, data.deployment, data.apiKey)
      if (!result.success) {
        throw new Error(result.error)
      }
    }

    // Save configuration
    await setupService.saveConfiguration(ctx.workspaceId, {
      organization: config.organization,
      project: config.project,
      patToken: undefined, // Don't update PAT
      metadataFields: config.metadata_fields?.filter((f): f is string => typeof f === 'string') || [],
      suggestionEndpoint: data.endpoint,
      suggestionDeployment: data.deployment,
      suggestionApiKey: data.apiKey,
      suggestionEnabled: true,
    })

    return {
      success: true,
    }
  })

/**
 * Tests Azure OpenAI connection without saving
 * Non-admin action for onboarding flow
 */
export const testOpenAIConnectionOnboarding = authActionWithWorkspace
  .schema(
    z.object({
      endpoint: z.string().url(),
      deployment: z.string().min(1),
      apiKey: z.string().min(1, 'API key is required'),
    })
  )
  .action(async ({ parsedInput: data }) => {
    // For onboarding, we always require all fields (no existing config to fall back to)
    const result = await testAzureOpenAIConnectionInternal(data.endpoint, data.deployment, data.apiKey)

    if (!result.success) {
      throw new Error(result.error)
    }

    return result
  })
