import { ADOConfiguration } from '@prisma/client'

import { BaseRepository } from './base.repository'

export class SetupRepository extends BaseRepository {
  /**
   * Gets the ADO configuration
   */
  async getConfiguration(): Promise<ADOConfiguration | null> {
    return this.execute(async () => {
      return await this.prisma!.aDOConfiguration.findFirst()
    })
  }

  /**
   * Checks if setup has been completed
   */
  async isSetupComplete(): Promise<boolean> {
    return this.execute(async () => {
      const config = await this.getConfiguration()
      return Boolean(config?.setupComplete)
    })
  }

  /**
   * Creates a new ADO configuration
   */
  async upsertConfiguration(data: {
    organization: string
    project: string
    team?: string
    patTokenEncrypted: string
    metadataFields: string[]
    clarityEndpoint?: string | null
    clarityDeployment?: string | null
    clarityApiKeyEncrypted?: string | null
    clarityRules?: string[]
    clarityUpdatedAt?: Date | null
  }): Promise<ADOConfiguration> {
    return this.execute(async () => {
      const existing = await this.prisma!.aDOConfiguration.findFirst()

      if (existing) {
        return await this.prisma!.aDOConfiguration.update({
          where: { id: existing.id },
          data: {
            organization: data.organization,
            project: data.project,
            team: data.team,
            patTokenEncrypted: data.patTokenEncrypted,
            metadataFields: data.metadataFields,
            setupComplete: existing.setupComplete,
            ...(data.clarityEndpoint !== undefined ? { clarityEndpoint: data.clarityEndpoint } : {}),
            ...(data.clarityDeployment !== undefined ? { clarityDeployment: data.clarityDeployment } : {}),
            ...(data.clarityApiKeyEncrypted !== undefined
              ? { clarityApiKeyEncrypted: data.clarityApiKeyEncrypted }
              : {}),
            ...(data.clarityRules !== undefined ? { clarityRules: data.clarityRules } : {}),
            ...(data.clarityUpdatedAt !== undefined ? { clarityUpdatedAt: data.clarityUpdatedAt } : {}),
          },
        })
      }

      return await this.prisma!.aDOConfiguration.create({
        data: {
          organization: data.organization,
          project: data.project,
          team: data.team,
          patTokenEncrypted: data.patTokenEncrypted,
          metadataFields: data.metadataFields,
          clarityEndpoint: data.clarityEndpoint ?? null,
          clarityDeployment: data.clarityDeployment ?? null,
          clarityApiKeyEncrypted: data.clarityApiKeyEncrypted ?? null,
          clarityRules: data.clarityRules ?? [],
          clarityUpdatedAt: data.clarityUpdatedAt ?? null,
          setupComplete: false,
        },
      })
    })
  }

  /**
   * Updates the last sync information
   */
  async updateSyncInfo(
    configId: string,
    itemCount: number,
    options: { markComplete?: boolean } = {},
  ): Promise<ADOConfiguration> {
    return this.execute(async () => {
      return await this.prisma!.aDOConfiguration.update({
        where: { id: configId },
        data: {
          lastSyncAt: new Date(),
          lastSyncItemCount: itemCount,
          ...(options.markComplete ? { setupComplete: true } : {}),
        },
      })
    })
  }

  async markSetupComplete(configId: string): Promise<void> {
    await this.execute(async () => {
      await this.prisma!.aDOConfiguration.update({
        where: { id: configId },
        data: { setupComplete: true },
      })
    })
  }

  /**
   * Updates the PAT token
   */
  async updatePATToken(configId: string, patTokenEncrypted: string): Promise<ADOConfiguration> {
    return this.execute(async () => {
      return await this.prisma!.aDOConfiguration.update({
        where: { id: configId },
        data: { patTokenEncrypted },
      })
    })
  }

  async updateClarityConfiguration(
    configId: string,
    data: {
      clarityEndpoint?: string | null
      clarityDeployment?: string | null
      clarityApiKeyEncrypted?: string | null
      clarityRules?: string[]
    },
  ): Promise<ADOConfiguration> {
    return this.execute(async () => {
      return await this.prisma!.aDOConfiguration.update({
        where: { id: configId },
        data: {
          ...(data.clarityEndpoint !== undefined ? { clarityEndpoint: data.clarityEndpoint } : {}),
          ...(data.clarityDeployment !== undefined ? { clarityDeployment: data.clarityDeployment } : {}),
          ...(data.clarityApiKeyEncrypted !== undefined
            ? { clarityApiKeyEncrypted: data.clarityApiKeyEncrypted }
            : {}),
          ...(data.clarityRules !== undefined ? { clarityRules: data.clarityRules } : {}),
          clarityUpdatedAt: new Date(),
        },
      })
    })
  }
}

// Export singleton instance
export const setupRepository = new SetupRepository()
