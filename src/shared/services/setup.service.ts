import { encrypt } from '../crypto/encryption'
import { countUsers } from '@/lib/db/queries/users'
import {
  getAdoConfiguration,
  upsertAdoConfiguration,
  updateSyncInfo as updateConfigSyncInfo,
  markSetupComplete as markConfigSetupComplete,
  clearSetupComplete as clearConfigSetupComplete
} from '@/lib/db/queries/settings'
import { DEFAULT_METADATA_FIELDS, isMetadataFieldId } from '../metadata'
import {
  DEFAULT_ACTIVE_SUGGESTION_RULE_IDS,
  DEFAULT_SUGGESTION_RULES,
  type SuggestionRuleId,
} from '../suggestion/rules'
import type { Database } from '@/lib/db/database.types'

type Workspace = Database['public']['Tables']['workspaces']['Row']

export class SetupService {
  /**
   * Tests Azure DevOps connection (no workspaceId needed - just testing credentials)
   */
  async testADOConnection(config: {
    organization: string
    project: string
    patToken: string
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const auth = Buffer.from(`:${config.patToken}`).toString('base64')

      // First, validate the PAT token using the connectionData endpoint
      // This endpoint returns proper JSON errors instead of HTML redirects
      const connectionUrl = `https://dev.azure.com/${config.organization}/_apis/connectionData`

      const connectionResponse = await fetch(connectionUrl, {
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-TFS-FedAuthRedirect': 'Suppress',
        },
      })

      // Check for authentication failures
      if (connectionResponse.status === 401 || connectionResponse.status === 403) {
        return { success: false, error: 'Invalid PAT token or insufficient permissions' }
      }

      if (connectionResponse.status !== 200) {
        // Try to parse JSON error response
        let errorMessage = 'Authentication failed'
        try {
          const errorJson = await connectionResponse.json()

          // Azure DevOps returns errors in this format:
          // { "$id": "1", "message": "TF400813: ...", ... }
          if (errorJson.message) {
            errorMessage = errorJson.message
          } else if (errorJson.error?.message) {
            errorMessage = errorJson.error.message
          } else if (typeof errorJson === 'string') {
            errorMessage = errorJson
          } else {
            errorMessage = `Authentication failed (${connectionResponse.status})`
          }
        } catch (e) {
          errorMessage = `Authentication failed (${connectionResponse.status}: ${connectionResponse.statusText})`
        }

        return { success: false, error: errorMessage }
      }

      // PAT is valid, now verify the project exists
      const projectUrl = `https://dev.azure.com/${config.organization}/_apis/projects/${config.project}`

      const projectResponse = await fetch(projectUrl, {
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-TFS-FedAuthRedirect': 'Suppress',
        },
      })

      if (projectResponse.status === 404) {
        return { success: false, error: 'Project not found. Check Azure DevOps organization and project names.' }
      }

      if (projectResponse.status !== 200) {
        // Try to parse JSON error response
        let errorMessage = 'Failed to access project'
        try {
          const errorJson = await projectResponse.json()

          // Azure DevOps returns errors in this format:
          // { "$id": "1", "message": "TF400813: ...", ... }
          if (errorJson.message) {
            errorMessage = errorJson.message
          } else if (errorJson.error?.message) {
            errorMessage = errorJson.error.message
          } else if (typeof errorJson === 'string') {
            errorMessage = errorJson
          } else {
            errorMessage = `Failed to access project (${projectResponse.status})`
          }
        } catch (e) {
          errorMessage = `Failed to access project (${projectResponse.status}: ${projectResponse.statusText})`
        }

        return { success: false, error: errorMessage }
      }

      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      }
    }
  }

  /**
   * Checks if Azure DevOps is configured for a workspace
   *
   * ADO is considered configured if:
   * - Workspace name exists
   * - Project name exists
   * - PAT token is encrypted and stored
   */
  async isADOConfigured(workspaceId: string): Promise<boolean> {
    const config = await getAdoConfiguration(workspaceId)
    const isConfigured = Boolean(
      config?.organization &&
      config?.project &&
      config?.pat_token_encrypted
    )
    console.log('[SetupService] isADOConfigured check:', {
      workspaceId,
      hasConfig: !!config,
      organization: config?.organization,
      project: config?.project,
      hasPAT: !!config?.pat_token_encrypted,
      result: isConfigured,
    })
    return isConfigured
  }

  /**
   * Checks if setup is complete for a workspace
   */
  async isSetupComplete(workspaceId: string): Promise<boolean> {
    const [adoConfigured, userCount] = await Promise.all([
      this.isADOConfigured(workspaceId),
      countUsers(),
    ])

    return adoConfigured && userCount > 0
  }

  /**
   * Returns true when the system still needs onboarding.
   * Onboarding means at least one user exists.
   */
  async needsOnboarding(): Promise<boolean> {
    const userCount = await countUsers()
    return userCount === 0
  }

  /**
   * Gets the current configuration for a workspace
   */
  async getConfiguration(workspaceId: string) {
    return await getAdoConfiguration(workspaceId)
  }

  /**
   * Saves system configuration with encrypted secrets for a workspace
   */
  async saveConfiguration(
    workspaceId: string,
    config: {
      organization: string
      project: string
      team?: string
      patToken?: string
      metadataFields?: string[]
      suggestionEndpoint?: string | null
      suggestionDeployment?: string | null
      suggestionApiKey?: string
      suggestionRules?: SuggestionRuleId[]
      suggestionEnabled?: boolean
    }
  ): Promise<Workspace> {
    const existing = await getAdoConfiguration(workspaceId)

    // Determine which metadata fields to persist
    const selectedMetadata = (config.metadataFields && config.metadataFields.length > 0
      ? config.metadataFields.filter(isMetadataFieldId)
      : existing?.metadata_fields?.filter(isMetadataFieldId) || DEFAULT_METADATA_FIELDS) as string[]

    const patTokenEncrypted = config.patToken
      ? encrypt(config.patToken)
      : existing?.pat_token_encrypted

    const previouslyEnabled = Boolean(
      existing?.suggestion_endpoint && existing?.suggestion_deployment && existing?.suggestion_api_key_encrypted,
    )
    const suggestionEnabled = config.suggestionEnabled ?? previouslyEnabled

    const suggestionEndpoint = suggestionEnabled
      ? config.suggestionEndpoint ?? existing?.suggestion_endpoint ?? null
      : null
    const suggestionDeployment = suggestionEnabled
      ? config.suggestionDeployment ?? existing?.suggestion_deployment ?? null
      : null

    const normalizedSuggestionRules = suggestionEnabled
      ? Array.from(
          new Set(
            (config.suggestionRules && config.suggestionRules.length > 0
              ? config.suggestionRules
              : existing?.suggestion_rules?.length
                ? (existing.suggestion_rules as unknown as SuggestionRuleId[])
                : DEFAULT_ACTIVE_SUGGESTION_RULE_IDS) as SuggestionRuleId[],
          ),
        )
      : []

    const suggestionApiKeyEncrypted = suggestionEnabled
      ? config.suggestionApiKey
        ? encrypt(config.suggestionApiKey)
        : existing?.suggestion_api_key_encrypted ?? null
      : null

    const existingSuggestionRules = (existing?.suggestion_rules as unknown as SuggestionRuleId[] | undefined) ?? []
    const suggestionRulesChanged = suggestionEnabled
      ? normalizedSuggestionRules.length !== existingSuggestionRules.length ||
        normalizedSuggestionRules.some((rule) => !existingSuggestionRules.includes(rule))
      : existingSuggestionRules.length > 0
    const suggestionEndpointChanged = suggestionEnabled
      ? suggestionEndpoint !== existing?.suggestion_endpoint
      : Boolean(existing?.suggestion_endpoint)
    const suggestionDeploymentChanged = suggestionEnabled
      ? suggestionDeployment !== existing?.suggestion_deployment
      : Boolean(existing?.suggestion_deployment)
    const suggestionApiKeyChanged = suggestionEnabled ? Boolean(config.suggestionApiKey) : Boolean(existing?.suggestion_api_key_encrypted)
    const suggestionEnabledChanged = suggestionEnabled !== previouslyEnabled
    const suggestionUpdatedAt =
      suggestionEnabledChanged ||
      suggestionEndpointChanged ||
      suggestionDeploymentChanged ||
      suggestionApiKeyChanged ||
      suggestionRulesChanged
        ? new Date().toISOString()
        : existing?.suggestion_updated_at ?? null

    if (suggestionEnabled) {
      if (!suggestionEndpoint || !suggestionDeployment) {
        throw new Error('Azure OpenAI endpoint and deployment are required for suggestion scoring.')
      }
      if (!suggestionApiKeyEncrypted) {
        throw new Error('Azure OpenAI API key is required for suggestion scoring.')
      }
    }

    if (!patTokenEncrypted) {
      throw new Error('A Personal Access Token is required to configure Azure DevOps.')
    }

    return await upsertAdoConfiguration(workspaceId, {
      organization: config.organization,
      project: config.project,
      team: config.team,
      pat_token_encrypted: patTokenEncrypted,
      metadata_fields: selectedMetadata,
      suggestion_endpoint: suggestionEndpoint,
      suggestion_deployment: suggestionDeployment,
      suggestion_api_key_encrypted: suggestionApiKeyEncrypted,
      suggestion_rules: normalizedSuggestionRules as unknown as string[],
      suggestion_updated_at: suggestionUpdatedAt,
    })
  }

  /**
   * Updates sync information after a sync completes for a workspace
   */
  async updateSyncInfo(
    workspaceId: string,
    itemCount: number,
    options: { markComplete?: boolean } = {},
  ): Promise<void> {
    await updateConfigSyncInfo(workspaceId, itemCount, options)
  }

  /**
   * Marks setup as complete for a workspace
   */
  async markSetupComplete(workspaceId: string): Promise<void> {
    await markConfigSetupComplete(workspaceId)
  }

  /**
   * Clears setup completion for a workspace (for unlinking/disconnecting Azure DevOps)
   * This will trigger the setup guard to redirect admins to /settings/ado
   */
  async clearSetupCompletion(workspaceId: string): Promise<void> {
    await clearConfigSetupComplete(workspaceId)
  }

  getDefaultSuggestionRules() {
    return DEFAULT_SUGGESTION_RULES
  }

  /**
   * Checks if suggestion configuration exists for a workspace
   */
  async hasSuggestionConfiguration(workspaceId: string): Promise<boolean> {
    const config = await getAdoConfiguration(workspaceId)
    if (!config) {
      return false
    }

    return Boolean(config.suggestion_endpoint && config.suggestion_deployment && config.suggestion_api_key_encrypted)
  }
}

// Export singleton instance
export const setupService = new SetupService()
