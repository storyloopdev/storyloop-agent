import { syncService } from '../services/sync.service'

export interface AdoSyncJobPayload {
  /**
   * Organization ID to sync
   */
  organizationId: string
  /**
   * Optional configuration ID to sync. If not provided, uses default config.
   */
  configurationId?: string
  /**
   * Optional: Trigger source for logging
   */
  triggeredBy?: 'manual' | 'scheduled' | 'admin'
}

export interface AdoSyncJobContext {
  workerId: string
  logger: (level: 'info' | 'warn' | 'error', message: string, meta?: Record<string, unknown>) => void
}

export interface AdoSyncJobResult {
  success: boolean
  imported: number
  updated: number
  skipped: number
  fetched: number
  error?: string
  runId?: string
}

/**
 * Process an ADO sync job
 * This is called by the worker to execute background ADO syncs
 */
export async function processAdoSyncJob(
  payload: AdoSyncJobPayload | null,
  context: AdoSyncJobContext,
): Promise<AdoSyncJobResult> {
  const { logger, workerId } = context

  if (!payload || !payload.organizationId) {
    throw new Error('Organization ID is required for ADO sync job')
  }

  const triggeredBy = payload.triggeredBy ?? 'scheduled'

  logger('info', 'Starting ADO sync job', {
    organizationId: payload.organizationId,
    triggeredBy,
    configurationId: payload.configurationId,
  })

  try {
    // Call the existing sync service
    const result = await syncService.syncFromADO(payload.organizationId)

    if (!result.success) {
      throw new Error(result.error || 'Sync failed without error message')
    }

    logger('info', 'ADO sync completed successfully', {
      imported: result.imported,
      updated: result.updated,
      skipped: result.skipped,
      fetched: result.fetched,
      runId: result.runId,
    })

    return {
      success: true,
      imported: result.imported ?? 0,
      updated: result.updated ?? 0,
      skipped: result.skipped ?? 0,
      fetched: result.fetched ?? 0,
      runId: result.runId,
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown sync error'

    logger('error', 'ADO sync job failed', {
      error: errorMessage,
      stack: error instanceof Error ? error.stack : undefined,
    })

    return {
      success: false,
      imported: 0,
      updated: 0,
      skipped: 0,
      fetched: 0,
      error: errorMessage,
    }
  }
}
