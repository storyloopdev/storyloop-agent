'use server'

import { z } from 'zod'

import { adminAction, authActionWithWorkspace } from '@/lib/actions'
import { decrypt } from '@shared/crypto/encryption'
import { formatNetworkError, parseAzureOpenAIError } from '@shared/errors'
import { setupService } from '@shared/services/setup.service'
import { syncService } from '@shared/services/sync.service'
import {
  getAdoConfiguration,
  updateReviewFieldsConfig,
  updateMetadataFieldsConfig,
  updateExclusionsConfig,
} from '@/lib/db/queries/settings'
import {
  SetupConnectionSchema,
  transformSetupConnectionInput,
} from '@shared/validations/setup'
import { searchAdoFields, searchAdoMetadataFields } from '@shared/ado/fields-api'
import { searchAreaPaths } from '@shared/ado/classifications-api'
import { MIN_SEARCH_CHARS, type ReviewFieldConfig } from '@shared/review-fields'
import {
  MIN_SEARCH_CHARS as MIN_METADATA_SEARCH_CHARS,
  ALLOWED_METADATA_FIELD_TYPES,
} from '@shared/metadata-fields'
import {
  MIN_SEARCH_CHARS as MIN_SCOPE_SEARCH_CHARS,
  MAX_SEARCH_RESULTS as MAX_SCOPE_SEARCH_RESULTS,
  SCOPE_OPERATORS,
  type ScopeRule,
} from '@shared/scope-config'
import { getScopeRulesConfig, updateScopeRulesConfig, updateWorkItemTypeRulesConfig } from '@/lib/db/queries/settings'
import {
  validateExclusions,
  EXCLUSION_TYPES,
  type ExclusionConfig,
} from '@shared/exclusions'
import {
  validateWorkItemTypeRules,
  type WorkItemTypeRule,
} from '@shared/work-item-type-config'
import { fetchWorkItemTypesSorted } from '@shared/ado/work-item-types-api'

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

// ========== AZURE OPENAI CONFIGURATION ACTIONS ==========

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
    return {
      success: false,
      error: formatNetworkError(error, 'Azure OpenAI connection'),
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

// ========== REVIEW FIELDS CONFIGURATION ACTIONS ==========

/**
 * Searches Azure DevOps fields for review configuration
 * Returns only text-compatible fields (string, html, plainText)
 * Admin-only action
 */
export const searchAdoFieldsAction = adminAction
  .schema(
    z.object({
      query: z.string().min(MIN_SEARCH_CHARS),
    })
  )
  .action(async ({ parsedInput: data, ctx }) => {
    const config = await getAdoConfiguration(ctx.workspaceId)

    if (!config?.pat_token_encrypted) {
      throw new Error('Azure DevOps not configured')
    }

    const results = await searchAdoFields(
      {
        organization: config.organization,
        project: config.project,
        patToken: decrypt(config.pat_token_encrypted),
      },
      data.query
    )

    return results
  })

/**
 * Updates review field configuration for a workspace
 * Admin-only action
 */
const ReviewFieldConfigSchema = z.object({
  id: z.string().min(1),
  adoReferenceName: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(['string', 'html', 'plainText']),
  priority: z.number().min(1).max(5),
})

export const updateReviewFieldsAction = adminAction
  .schema(
    z.object({
      reviewFields: z.array(ReviewFieldConfigSchema).max(5),
    })
  )
  .action(async ({ parsedInput: data, ctx }) => {
    await updateReviewFieldsConfig(ctx.workspaceId, data.reviewFields)

    return {
      success: true,
    }
  })

// ========== METADATA FIELDS CONFIGURATION ACTIONS ==========

/**
 * Searches Azure DevOps fields for metadata configuration
 * Returns fields compatible with metadata display (integer, string, treePath, dateTime, identity, boolean, double)
 * Admin-only action
 */
export const searchAdoMetadataFieldsAction = adminAction
  .schema(
    z.object({
      query: z.string().min(MIN_METADATA_SEARCH_CHARS),
    })
  )
  .action(async ({ parsedInput: data, ctx }) => {
    const config = await getAdoConfiguration(ctx.workspaceId)

    if (!config?.pat_token_encrypted) {
      throw new Error('Azure DevOps not configured')
    }

    const results = await searchAdoMetadataFields(
      {
        organization: config.organization,
        project: config.project,
        patToken: decrypt(config.pat_token_encrypted),
      },
      data.query
    )

    return results
  })

/**
 * Updates metadata field configuration for a workspace
 * Admin-only action
 */
const MetadataFieldConfigSchema = z.object({
  id: z.string().min(1),
  adoReferenceName: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(ALLOWED_METADATA_FIELD_TYPES),
  priority: z.number().min(1).max(5),
})

export const updateMetadataFieldsAction = adminAction
  .schema(
    z.object({
      metadataFields: z.array(MetadataFieldConfigSchema).max(5),
    })
  )
  .action(async ({ parsedInput: data, ctx }) => {
    await updateMetadataFieldsConfig(ctx.workspaceId, data.metadataFields)

    return {
      success: true,
    }
  })

// ========== SCOPE (AREA PATH) CONFIGURATION ACTIONS ==========

/**
 * Searches Azure DevOps area paths for scope configuration
 * Admin-only action
 */
export const searchAreaPathsAction = adminAction
  .schema(
    z.object({
      query: z.string().min(MIN_SCOPE_SEARCH_CHARS),
    })
  )
  .action(async ({ parsedInput: data, ctx }) => {
    const config = await getAdoConfiguration(ctx.workspaceId)

    if (!config?.pat_token_encrypted) {
      throw new Error('Azure DevOps not configured')
    }

    const results = await searchAreaPaths(
      {
        organization: config.organization,
        project: config.project,
        patToken: decrypt(config.pat_token_encrypted),
      },
      data.query
    )

    return results.slice(0, MAX_SCOPE_SEARCH_RESULTS)
  })

/**
 * Scope rule schema for validation
 */
const ScopeRuleSchema = z.object({
  id: z.string().min(1),
  path: z.string().min(1),
  operator: z.enum(SCOPE_OPERATORS),
})

/**
 * Updates scope rules configuration for a workspace
 * Admin-only action
 */
export const updateScopeRulesAction = adminAction
  .schema(
    z.object({
      rules: z.array(ScopeRuleSchema),
    })
  )
  .action(async ({ parsedInput: data, ctx }) => {
    await updateScopeRulesConfig(ctx.workspaceId, data.rules)

    return {
      success: true,
    }
  })

// ========== EXCLUSIONS CONFIGURATION ACTIONS ==========

/**
 * Exclusion config schema for validation
 */
const ExclusionConfigSchema = z.object({
  id: z.string().min(1),
  type: z.enum(EXCLUSION_TYPES),
  fieldId: z.string().min(1),
  enabled: z.boolean(),
  params: z
    .object({
      type: z.enum(EXCLUSION_TYPES),
      text: z.string().optional(),
      caseSensitive: z.boolean().optional(),
    })
    .optional(),
})

/**
 * Updates exclusions configuration for a workspace
 * Admin-only action
 */
export const updateExclusionsAction = adminAction
  .schema(
    z.object({
      exclusions: z.array(ExclusionConfigSchema),
    })
  )
  .action(async ({ parsedInput: data, ctx }) => {
    // Validate exclusions using shared validation
    const validatedExclusions = validateExclusions(data.exclusions)

    if (validatedExclusions.length !== data.exclusions.length) {
      throw new Error('Invalid exclusion configuration')
    }

    await updateExclusionsConfig(ctx.workspaceId, validatedExclusions)

    return {
      success: true,
    }
  })

// ========== WORK ITEM TYPE CONFIGURATION ACTIONS ==========

/**
 * Fetches available work item types from Azure DevOps
 * Admin-only action
 */
export const fetchWorkItemTypesAction = adminAction.action(async ({ ctx }) => {
  const config = await getAdoConfiguration(ctx.workspaceId)

  if (!config?.pat_token_encrypted) {
    throw new Error('Azure DevOps not configured')
  }

  const results = await fetchWorkItemTypesSorted({
    organization: config.organization,
    project: config.project,
    patToken: decrypt(config.pat_token_encrypted),
  })

  return results
})

/**
 * Work item type rule schema for validation
 */
const WorkItemTypeRuleSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
})

/**
 * Updates work item type rules configuration for a workspace
 * Admin-only action
 */
export const updateWorkItemTypeRulesAction = adminAction
  .schema(
    z.object({
      rules: z.array(WorkItemTypeRuleSchema),
    })
  )
  .action(async ({ parsedInput: data, ctx }) => {
    // Validate rules using shared validation
    const validatedRules = validateWorkItemTypeRules(data.rules)

    if (validatedRules.length !== data.rules.length) {
      throw new Error('Invalid work item type rule configuration')
    }

    await updateWorkItemTypeRulesConfig(ctx.workspaceId, validatedRules)

    return {
      success: true,
    }
  })


