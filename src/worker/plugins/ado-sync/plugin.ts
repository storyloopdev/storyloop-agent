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
  processAdoSyncJob,
  type AdoSyncJobPayload,
  type AdoSyncJobResult,
} from '@shared/jobs/ado-sync.service'

/**
 * ADO Sync Plugin
 *
 * Syncs work items from Azure DevOps to the local database.
 * Runs periodically or on-demand to keep work items up to date.
 */
export class AdoSyncPlugin implements JobPlugin<AdoSyncJobPayload, AdoSyncJobResult> {
  readonly type = 'ADO_SYNC' as BackgroundJobType
  readonly name = 'ado-sync'
  readonly version = '1.0.0'

  constructor(
    private readonly retryStrategy: RetryStrategy,
    private readonly maxConcurrency: number = 1, // ADO sync is I/O bound, one at a time
    private readonly timeoutMs: number = 600_000, // 10 minutes
  ) {}

  async execute(
    payload: unknown,
    context: JobExecutionContext
  ): Promise<JobResult<AdoSyncJobResult>> {
    // Validate payload (ADO sync can run with empty payload)
    const adoPayload = this.validatePayload(payload)

    // Adapt context logger to ADO sync logger format
    const logger = (level: 'info' | 'warn' | 'error', message: string, meta?: Record<string, unknown>) => {
      context.logger[level](message, meta)
    }

    // Execute ADO sync job
    try {
      const result: AdoSyncJobResult = await processAdoSyncJob(adoPayload, {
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
      context.logger.error('ADO sync job failed with exception', { error: errorMessage })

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
      // No rate limiter needed for ADO sync
      requiredCapabilities: ['ado-access'],
    }
  }

  async healthCheck(): Promise<HealthStatus> {
    // Could check ADO API connectivity here
    return {
      healthy: true,
      message: 'ADO sync plugin ready',
    }
  }

  /**
   * Validate and normalize payload
   */
  private validatePayload(payload: unknown): AdoSyncJobPayload | null {
    if (!payload) {
      return null
    }

    if (typeof payload !== 'object' || payload === null) {
      return null
    }

    const obj = payload as Record<string, unknown>

    return {
      organizationId:
        typeof obj.organizationId === 'string' ? obj.organizationId : '',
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
