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
  DEFAULT_ACTIVE_CLARITY_RULE_IDS,
  DEFAULT_CLARITY_RULES,
  type ClarityRuleId,
} from '../clarity/rules'
import type { Database } from '@/lib/db/database.types'

type Organization = Database['public']['Tables']['organizations']['Row']

export class SetupService {
  /**
   * Tests Azure DevOps connection (no organizationId needed - just testing credentials)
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
        return { success: false, error: 'Project not found. Check organization and project names.' }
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
   * Checks if Azure DevOps is configured for an organization
   *
   * ADO is considered configured if:
   * - Organization name exists
   * - Project name exists
   * - PAT token is encrypted and stored
   */
  async isADOConfigured(organizationId: string): Promise<boolean> {
    const config = await getAdoConfiguration(organizationId)
    const isConfigured = Boolean(
      config?.organization &&
      config?.project &&
      config?.pat_token_encrypted
    )
    console.log('[SetupService] isADOConfigured check:', {
      organizationId,
      hasConfig: !!config,
      organization: config?.organization,
      project: config?.project,
      hasPAT: !!config?.pat_token_encrypted,
      result: isConfigured,
    })
    return isConfigured
  }

  /**
   * Checks if setup is complete for an organization
   */
  async isSetupComplete(organizationId: string): Promise<boolean> {
    const [adoConfigured, userCount] = await Promise.all([
      this.isADOConfigured(organizationId),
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
   * Gets the current configuration for an organization
   */
  async getConfiguration(organizationId: string) {
    return await getAdoConfiguration(organizationId)
  }

  /**
   * Saves system configuration with encrypted secrets for an organization
   */
  async saveConfiguration(
    organizationId: string,
    config: {
      organization: string
      project: string
      team?: string
      patToken?: string
      metadataFields?: string[]
      clarityEndpoint?: string | null
      clarityDeployment?: string | null
      clarityApiKey?: string
      clarityRules?: ClarityRuleId[]
      clarityEnabled?: boolean
    }
  ): Promise<Organization> {
    const existing = await getAdoConfiguration(organizationId)

    // Determine which metadata fields to persist
    const selectedMetadata = (config.metadataFields && config.metadataFields.length > 0
      ? config.metadataFields.filter(isMetadataFieldId)
      : existing?.metadata_fields?.filter(isMetadataFieldId) || DEFAULT_METADATA_FIELDS) as string[]

    const patTokenEncrypted = config.patToken
      ? encrypt(config.patToken)
      : existing?.pat_token_encrypted

    const previouslyEnabled = Boolean(
      existing?.clarity_endpoint && existing?.clarity_deployment && existing?.clarity_api_key_encrypted,
    )
    const clarityEnabled = config.clarityEnabled ?? previouslyEnabled

    const clarityEndpoint = clarityEnabled
      ? config.clarityEndpoint ?? existing?.clarity_endpoint ?? null
      : null
    const clarityDeployment = clarityEnabled
      ? config.clarityDeployment ?? existing?.clarity_deployment ?? null
      : null

    const normalizedClarityRules = clarityEnabled
      ? Array.from(
          new Set(
            (config.clarityRules && config.clarityRules.length > 0
              ? config.clarityRules
              : existing?.clarity_rules?.length
                ? (existing.clarity_rules as unknown as ClarityRuleId[])
                : DEFAULT_ACTIVE_CLARITY_RULE_IDS) as ClarityRuleId[],
          ),
        )
      : []

    const clarityApiKeyEncrypted = clarityEnabled
      ? config.clarityApiKey
        ? encrypt(config.clarityApiKey)
        : existing?.clarity_api_key_encrypted ?? null
      : null

    const existingClarityRules = (existing?.clarity_rules as unknown as ClarityRuleId[] | undefined) ?? []
    const clarityRulesChanged = clarityEnabled
      ? normalizedClarityRules.length !== existingClarityRules.length ||
        normalizedClarityRules.some((rule) => !existingClarityRules.includes(rule))
      : existingClarityRules.length > 0
    const clarityEndpointChanged = clarityEnabled
      ? clarityEndpoint !== existing?.clarity_endpoint
      : Boolean(existing?.clarity_endpoint)
    const clarityDeploymentChanged = clarityEnabled
      ? clarityDeployment !== existing?.clarity_deployment
      : Boolean(existing?.clarity_deployment)
    const clarityApiKeyChanged = clarityEnabled ? Boolean(config.clarityApiKey) : Boolean(existing?.clarity_api_key_encrypted)
    const clarityEnabledChanged = clarityEnabled !== previouslyEnabled
    const clarityUpdatedAt =
      clarityEnabledChanged ||
      clarityEndpointChanged ||
      clarityDeploymentChanged ||
      clarityApiKeyChanged ||
      clarityRulesChanged
        ? new Date().toISOString()
        : existing?.clarity_updated_at ?? null

    if (clarityEnabled) {
      if (!clarityEndpoint || !clarityDeployment) {
        throw new Error('Azure OpenAI endpoint and deployment are required for clarity scoring.')
      }
      if (!clarityApiKeyEncrypted) {
        throw new Error('Azure OpenAI API key is required for clarity scoring.')
      }
    }

    if (!patTokenEncrypted) {
      throw new Error('A Personal Access Token is required to configure Azure DevOps.')
    }

    return await upsertAdoConfiguration(organizationId, {
      organization: config.organization,
      project: config.project,
      team: config.team,
      pat_token_encrypted: patTokenEncrypted,
      metadata_fields: selectedMetadata,
      clarity_endpoint: clarityEndpoint,
      clarity_deployment: clarityDeployment,
      clarity_api_key_encrypted: clarityApiKeyEncrypted,
      clarity_rules: normalizedClarityRules as unknown as string[],
      clarity_updated_at: clarityUpdatedAt,
    })
  }

  /**
   * Updates sync information after a sync completes for an organization
   */
  async updateSyncInfo(
    organizationId: string,
    itemCount: number,
    options: { markComplete?: boolean } = {},
  ): Promise<void> {
    await updateConfigSyncInfo(organizationId, itemCount, options)
  }

  /**
   * Marks setup as complete for an organization
   */
  async markSetupComplete(organizationId: string): Promise<void> {
    await markConfigSetupComplete(organizationId)
  }

  /**
   * Clears setup completion for an organization (for unlinking/disconnecting Azure DevOps)
   * This will trigger the setup guard to redirect admins to /settings/ado
   */
  async clearSetupCompletion(organizationId: string): Promise<void> {
    await clearConfigSetupComplete(organizationId)
  }

  getDefaultClarityRules() {
    return DEFAULT_CLARITY_RULES
  }

  /**
   * Checks if clarity configuration exists for an organization
   */
  async hasClarityConfiguration(organizationId: string): Promise<boolean> {
    const config = await getAdoConfiguration(organizationId)
    if (!config) {
      return false
    }

    return Boolean(config.clarity_endpoint && config.clarity_deployment && config.clarity_api_key_encrypted)
  }
}

// Export singleton instance
export const setupService = new SetupService()
