'use server'

import { authService } from '@shared/services/auth.service'
import { setupService } from '@shared/services/setup.service'
import { syncService } from '@shared/services/sync.service'
import { CompleteSetupSchema, type CompleteSetupInput } from '@shared/validations/setup'

interface CompleteSetupResult {
  success: boolean
  error?: string
  sync?: {
    imported: number
    updated: number
    skipped: number
  }
}

export async function completeSetup(payload: CompleteSetupInput): Promise<CompleteSetupResult> {
  const parsed = CompleteSetupSchema.safeParse(payload)
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid setup data.',
    }
  }

  const data = parsed.data

  const alreadyConfigured = await setupService.isADOConfigured()
  if (alreadyConfigured) {
    return {
      success: false,
      error: 'Azure DevOps is already configured. Please sign in instead.',
    }
  }

  const hasUsers = await authService.hasUsers()
  if (hasUsers) {
    return {
      success: false,
      error: 'An administrator account already exists. Please sign in.',
    }
  }

  const connectionResult = await setupService.testADOConnection({
    organization: data.organization,
    project: data.project,
    patToken: data.patToken,
  })

  if (!connectionResult.success) {
    return {
      success: false,
      error: connectionResult.error ?? 'Failed to connect to Azure DevOps.',
    }
  }

  await setupService.saveConfiguration({
    organization: data.organization,
    project: data.project,
    patToken: data.patToken,
    metadataFields: data.metadataFields,
  })

  try {
    await authService.registerUser({
      email: data.adminEmail,
      name: data.adminName,
      password: data.adminPassword,
    })
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to create administrator account. Please try again.',
    }
  }

  const syncResult = await syncService.syncFromADO()
  if (!syncResult.success) {
    return {
      success: false,
      error: syncResult.error ?? 'Initial sync failed. Please verify access and try again.',
    }
  }

  await setupService.markSetupComplete()

  return {
    success: true,
    sync: {
      imported: syncResult.imported ?? 0,
      updated: syncResult.updated ?? 0,
      skipped: syncResult.skipped ?? 0,
    },
  }
}
