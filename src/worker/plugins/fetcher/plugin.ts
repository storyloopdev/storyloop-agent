import type { Database } from '@/lib/db/database.types'
import {
  JobPlugin,
  JobResult,
  JobExecutionContext,
  JobPluginConfig,
  HealthStatus,
} from '@/worker/core/interfaces'
import { RetryStrategy } from '@/worker/core/interfaces'

type BackgroundJobType = Database['public']['Enums']['background_job_type']
import {
  processFetcherTask,
  type FetcherTask,
  type FetcherTaskResult,
} from '@shared/jobs/fetcher.service'

/**
 * Fetcher Plugin
 *
 * Syncs work items from Azure DevOps to the local database.
 * Runs periodically or on-demand to keep work items up to date.
 */
export class FetcherPlugin implements JobPlugin<FetcherTask, FetcherTaskResult> {
  readonly type = 'FETCHER' as BackgroundJobType
  readonly name = 'fetcher'
  readonly version = '1.0.0'

  constructor(
    private readonly retryStrategy: RetryStrategy,
    private readonly maxConcurrency: number = 1, // Fetcher is I/O bound, one at a time
    private readonly timeoutMs: number = 600_000, // 10 minutes
  ) {}

  async execute(
    payload: unknown,
    context: JobExecutionContext
  ): Promise<JobResult<FetcherTaskResult>> {
    // Validate payload (fetcher can run with empty payload)
    const adoPayload = this.validatePayload(payload)

    // Adapt context logger to fetcher logger format
    const logger = (level: 'info' | 'warn' | 'error', message: string, meta?: Record<string, unknown>) => {
      context.logger[level](message, meta)
    }

    // Execute fetcher job
    try {
      const result: FetcherTaskResult = await processFetcherTask(adoPayload, {
        workerId: context.workerId,
        logger,
      })

      if (result.success) {
        return {
          status: 'success',
          data: result,
        }
      } else {
        return {
          status: 'failed',
          reason: result.error || 'Sync failed without error message',
          retryable: true, // Sync failures are usually transient
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error)
      context.logger.error('Fetcher job failed with exception', { error: errorMessage })

      return {
        status: 'failed',
        reason: errorMessage,
        retryable: true,
      }
    }
  }

  getConfig(): JobPluginConfig {
    return {
      maxConcurrency: this.maxConcurrency,
      timeoutMs: this.timeoutMs,
      retryStrategy: this.retryStrategy,
      // No rate limiter needed for fetcher
      requiredCapabilities: ['ado-access'],
    }
  }

  async healthCheck(): Promise<HealthStatus> {
    // Could check ADO API connectivity here
    return {
      healthy: true,
      message: 'Fetcher plugin ready',
    }
  }

  /**
   * Validate and normalize payload
   */
  private validatePayload(payload: unknown): FetcherTask | null {
    if (!payload) {
      return null
    }

    if (typeof payload !== 'object' || payload === null) {
      return null
    }

    const obj = payload as Record<string, unknown>

    return {
      workspaceId:
        typeof obj.workspaceId === 'string' ? obj.workspaceId : '',
      configurationId:
        typeof obj.configurationId === 'string' ? obj.configurationId : undefined,
      triggeredBy:
        obj.triggeredBy === 'manual' ||
        obj.triggeredBy === 'scheduled' ||
        obj.triggeredBy === 'admin'
          ? obj.triggeredBy
          : undefined,
    }
  }
}
