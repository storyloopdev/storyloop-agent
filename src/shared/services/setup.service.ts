import { ADOConfiguration } from '@prisma/client'

import { encrypt } from '../crypto/encryption'
import { userRepository } from '../repositories/user.repository'
import { setupRepository } from '../repositories/setup.repository'
import { DEFAULT_METADATA_FIELDS, isMetadataFieldId } from '../metadata'
import {
  DEFAULT_ACTIVE_CLARITY_RULE_IDS,
  DEFAULT_CLARITY_RULES,
  type ClarityRuleId,
} from '../clarity/rules'

export class SetupService {
  /**
   * Tests Azure DevOps connection
   */
  async testADOConnection(config: {
    organization: string
    project: string
    patToken: string
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const auth = Buffer.from(`:${config.patToken}`).toString('base64')
      const response = await fetch(
        `https://dev.azure.com/${config.organization}/_apis/projects/${config.project}?api-version=7.1`,
        {
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/json',
          },
        }
      )

      if (!response.ok) {
        if (response.status === 401) {
          return { success: false, error: 'Invalid PAT token or insufficient permissions' }
        }
        if (response.status === 404) {
          return { success: false, error: 'Project not found. Check organization and project names.' }
        }
        return { success: false, error: `Connection failed: ${response.statusText}` }
      }

      return { success: true }
    } catch (error) {
      console.error('Connection test error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      }
    }
  }

  /**
   * Checks if Azure DevOps is configured
   */
  async isADOConfigured(): Promise<boolean> {
    const config = await setupRepository.getConfiguration()
    return Boolean(config?.setupComplete)
  }

  /**
   * Checks if setup is complete
   */
  async isSetupComplete(): Promise<boolean> {
    const [adoConfigured, hasUsers] = await Promise.all([
      this.isADOConfigured(),
      userRepository.hasUsers(),
    ])

    return adoConfigured && hasUsers
  }

  /**
   * Returns true when the system still needs onboarding.
   * Onboarding means at least one user exists.
   */
  async needsOnboarding(): Promise<boolean> {
    const hasUsers = await userRepository.hasUsers()
    return !hasUsers
  }

  /**
   * Gets the current configuration
   */
  async getConfiguration(): Promise<ADOConfiguration | null> {
    return await setupRepository.getConfiguration()
  }

  /**
   * Creates a new ADO configuration with encrypted PAT token
   */
  async saveConfiguration(config: {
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
  }): Promise<ADOConfiguration> {
    const existing = await setupRepository.getConfiguration()

    // Determine which metadata fields to persist
    const selectedMetadata = (config.metadataFields && config.metadataFields.length > 0
      ? config.metadataFields.filter(isMetadataFieldId)
      : existing?.metadataFields?.filter(isMetadataFieldId) || DEFAULT_METADATA_FIELDS) as string[]

    const patTokenEncrypted = config.patToken
      ? encrypt(config.patToken)
      : existing?.patTokenEncrypted

    const previouslyEnabled = Boolean(
      existing?.clarityEndpoint && existing?.clarityDeployment && existing?.clarityApiKeyEncrypted,
    )
    const clarityEnabled = config.clarityEnabled ?? previouslyEnabled

    const clarityEndpoint = clarityEnabled
      ? config.clarityEndpoint ?? existing?.clarityEndpoint ?? null
      : null
    const clarityDeployment = clarityEnabled
      ? config.clarityDeployment ?? existing?.clarityDeployment ?? null
      : null

    const normalizedClarityRules = clarityEnabled
      ? Array.from(
          new Set(
            (config.clarityRules && config.clarityRules.length > 0
              ? config.clarityRules
              : existing?.clarityRules?.length
                ? (existing.clarityRules as ClarityRuleId[])
                : DEFAULT_ACTIVE_CLARITY_RULE_IDS) as ClarityRuleId[],
          ),
        )
      : []

    const clarityApiKeyEncrypted = clarityEnabled
      ? config.clarityApiKey
        ? encrypt(config.clarityApiKey)
        : existing?.clarityApiKeyEncrypted ?? null
      : null

    const existingClarityRules = (existing?.clarityRules as ClarityRuleId[] | undefined) ?? []
    const clarityRulesChanged = clarityEnabled
      ? normalizedClarityRules.length !== existingClarityRules.length ||
        normalizedClarityRules.some((rule) => !existingClarityRules.includes(rule))
      : existingClarityRules.length > 0
    const clarityEndpointChanged = clarityEnabled
      ? clarityEndpoint !== existing?.clarityEndpoint
      : Boolean(existing?.clarityEndpoint)
    const clarityDeploymentChanged = clarityEnabled
      ? clarityDeployment !== existing?.clarityDeployment
      : Boolean(existing?.clarityDeployment)
    const clarityApiKeyChanged = clarityEnabled ? Boolean(config.clarityApiKey) : Boolean(existing?.clarityApiKeyEncrypted)
    const clarityEnabledChanged = clarityEnabled !== previouslyEnabled
    const clarityUpdatedAt =
      clarityEnabledChanged ||
      clarityEndpointChanged ||
      clarityDeploymentChanged ||
      clarityApiKeyChanged ||
      clarityRulesChanged
        ? new Date()
        : existing?.clarityUpdatedAt ?? null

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

    return await setupRepository.upsertConfiguration({
      organization: config.organization,
      project: config.project,
      team: config.team,
      patTokenEncrypted,
      metadataFields: selectedMetadata,
      clarityEndpoint,
      clarityDeployment,
      clarityApiKeyEncrypted,
      clarityRules: normalizedClarityRules,
      clarityUpdatedAt,
    })
  }

  /**
   * Updates sync information after a sync completes
   */
  async updateSyncInfo(
    configId: string,
    itemCount: number,
    options: { markComplete?: boolean } = {},
  ): Promise<void> {
    const config = await setupRepository.getConfiguration()
    if (!config) {
      throw new Error('Configuration not found')
    }

    await setupRepository.updateSyncInfo(config.id, itemCount, options)
  }

  async markSetupComplete(): Promise<void> {
    const config = await setupRepository.getConfiguration()
    if (!config) {
      throw new Error('Configuration not found')
    }

    await setupRepository.markSetupComplete(config.id)
  }

  getDefaultClarityRules() {
    return DEFAULT_CLARITY_RULES
  }

  async hasClarityConfiguration(): Promise<boolean> {
    const config = await setupRepository.getConfiguration()
    if (!config) {
      return false
    }

    return Boolean(config.clarityEndpoint && config.clarityDeployment && config.clarityApiKeyEncrypted)
  }
}

// Export singleton instance
export const setupService = new SetupService()
