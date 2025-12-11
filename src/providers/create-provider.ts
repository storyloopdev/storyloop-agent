/**
 * Agent Provider Factory
 *
 * Creates work item provider instances from workspace configuration.
 * The agent uses this to abstract provider creation based on the
 * workspace's configured provider type (azure_devops, jira, etc.).
 */

import { createProvider } from '@shared/providers/provider-factory'
import type { IWorkItemProvider, ProviderType } from '@shared/providers/work-item-provider.interface'
import type { WorkspaceConfigResponse } from '@shared/types/agent'

/**
 * Configuration extracted from WorkspaceConfigResponse
 * for creating a provider instance.
 */
export interface AgentProviderConfig {
  type: ProviderType
  organization: string
  project: string
  team?: string
  patToken: string
}

/**
 * Creates a work item provider from workspace configuration.
 *
 * Extracts credentials and provider type from WorkspaceConfigResponse
 * and creates the appropriate provider instance.
 *
 * @param workspaceConfig - Configuration from /api/agent/workspace-config
 * @returns IWorkItemProvider instance
 * @throws Error if provider is not configured or credentials are missing
 *
 * @example
 * ```typescript
 * const provider = createAgentProvider(config)
 * const items = await provider.fetchWorkItems({
 *   scopeRules: config.scope_rules,
 *   workItemTypeRules: config.work_item_type_rules,
 *   statusRules: config.status_rules,
 *   limit: 500,
 * })
 * ```
 */
export function createAgentProvider(workspaceConfig: WorkspaceConfigResponse): IWorkItemProvider {
  // Validate required configuration
  if (!workspaceConfig.config_status.provider_configured) {
    throw new Error('Provider not configured. Please configure provider settings in the workspace.')
  }

  const providerType: ProviderType = workspaceConfig.provider_type ?? 'azure_devops'

  // Validate required fields
  if (!workspaceConfig.provider_organization) {
    throw new Error(`${providerType}: Organization not configured`)
  }
  if (!workspaceConfig.provider_project) {
    throw new Error(`${providerType}: Project not configured`)
  }
  if (!workspaceConfig.provider_pat_token) {
    throw new Error(`${providerType}: API key/PAT token not configured`)
  }

  // Create provider using shared factory
  return createProvider(providerType, {
    organization: workspaceConfig.provider_organization,
    project: workspaceConfig.provider_project,
    team: workspaceConfig.provider_team ?? undefined,
    patToken: workspaceConfig.provider_pat_token,
  })
}

/**
 * Extracts provider configuration from workspace config for logging/debugging.
 * Does NOT include sensitive credentials.
 */
export function getProviderConfigSummary(workspaceConfig: WorkspaceConfigResponse): {
  type: ProviderType
  organization: string | null
  project: string | null
  hasCredentials: boolean
  hasScopeRules: boolean
  hasWorkItemTypeRules: boolean
  hasStatusRules: boolean
} {
  return {
    type: workspaceConfig.provider_type ?? 'azure_devops',
    organization: workspaceConfig.provider_organization,
    project: workspaceConfig.provider_project,
    hasCredentials: Boolean(workspaceConfig.provider_pat_token),
    hasScopeRules: workspaceConfig.scope_rules.length > 0,
    hasWorkItemTypeRules: workspaceConfig.work_item_type_rules.length > 0,
    hasStatusRules: workspaceConfig.status_rules.length > 0,
  }
}
