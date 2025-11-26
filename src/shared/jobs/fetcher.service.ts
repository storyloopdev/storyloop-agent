import { syncService } from '../services/sync.service'

export interface FetcherTask {
  /**
   * Workspace ID to sync
   */
  workspaceId: string
  /**
   * Optional configuration ID to sync. If not provided, uses default config.
   */
  configurationId?: string
  /**
   * Optional: Trigger source for logging
   */
  triggeredBy?: 'manual' | 'scheduled' | 'admin'
}

export interface FetcherTaskContext {
  workerId: string
  logger: (level: 'info' | 'warn' | 'error', message: string, meta?: Record<string, unknown>) => void
}

export interface FetcherTaskResult {
  success: boolean
  imported: number
  updated: number
  skipped: number
  fetched: number
  error?: string
  runId?: string
}

/**
 * Process a fetcher task
 * This is called by the worker to execute background workspace syncs
 */
export async function processFetcherTask(
  task: FetcherTask | null,
  context: FetcherTaskContext,
): Promise<FetcherTaskResult> {
  const { logger, workerId } = context

  if (!task || !task.workspaceId) {
    throw new Error('Workspace ID is required for fetcher task')
  }

  const triggeredBy = task.triggeredBy ?? 'scheduled'

  logger('info', 'Starting fetcher task', {
    workspaceId: task.workspaceId,
    triggeredBy,
    configurationId: task.configurationId,
  })

  try {
    // Call the existing sync service
    const result = await syncService.fetchFromADO(task.workspaceId)

    if (!result.success) {
      throw new Error(result.error || 'Sync failed without error message')
    }

    logger('info', 'Fetcher task completed successfully', {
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

    logger('error', 'Fetcher task failed', {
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
