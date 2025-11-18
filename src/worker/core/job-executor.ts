import type { Database } from '@/lib/db/database.types'
import { db } from '@shared/db'
import { updateHeartbeat } from '@/lib/db/queries/agents'
import {
  JobPlugin,
  JobExecutionContext,
  JobResult,
  Logger,
  RetryStrategy,
} from './interfaces'
import { ClaimedJob } from './job-claimer'

type BackgroundJobStatus = Database['public']['Enums']['background_job_status']

// Status constants for type safety
const JobStatus = {
  PENDING: 'PENDING' as BackgroundJobStatus,
  RUNNING: 'RUNNING' as BackgroundJobStatus,
  COMPLETED: 'COMPLETED' as BackgroundJobStatus,
  FAILED: 'FAILED' as BackgroundJobStatus,
}

/**
 * Job executor handles the execution lifecycle of claimed jobs
 *
 * Responsibilities:
 * - Execute job with appropriate plugin
 * - Handle success/failure/skip outcomes
 * - Update job status in database
 * - Record metrics via agent repository
 * - Manage retry logic
 */
export class JobExecutor {
  constructor(
    private readonly workerId: string,
    private readonly logger: Logger,
    private readonly plugins: Map<string, JobPlugin>,
  ) {}

  /**
   * Execute a claimed job
   *
   * @param job - The job to execute
   * @returns true if executed successfully, false if failed
   */
  async execute(job: ClaimedJob): Promise<boolean> {
    const plugin = this.plugins.get(job.type)
    if (!plugin) {
      this.logger.error(`No plugin registered for job type ${job.type}`, {
        jobId: job.id,
        type: job.type,
      })
      await this.markFailed(job.id, 'No handler registered for job type', false)
      return false
    }

    const config = plugin.getConfig()
    const jobLogger = this.logger.child({ jobId: job.id, jobType: job.type })

    jobLogger.info('Processing job', {
      attempt: job.attempts,
      maxAttempts: job.maxAttempts,
    })

    // Create abort controller for timeout
    const abortController = new AbortController()
    const timeoutHandle = setTimeout(() => {
      abortController.abort()
    }, config.timeoutMs)

    const startTime = Date.now()

    try {
      const context: JobExecutionContext = {
        jobId: job.id,
        workerId: this.workerId,
        attempt: job.attempts,
        logger: jobLogger,
        signal: abortController.signal,
      }

      const result = await plugin.execute(job.payload, context)

      clearTimeout(timeoutHandle)
      const durationMs = Date.now() - startTime

      await this.handleResult(job, result, durationMs, config.retryStrategy)

      return result.status === 'success'
    } catch (error) {
      clearTimeout(timeoutHandle)
      const durationMs = Date.now() - startTime

      const errorMessage = error instanceof Error ? error.message : String(error)
      jobLogger.error('Job execution failed with error', {
        error: errorMessage,
        durationMs,
      })

      await this.handleError(job, error, config.retryStrategy)

      return false
    }
  }

  /**
   * Handle job result and update database accordingly
   */
  private async handleResult(
    job: ClaimedJob,
    result: JobResult,
    durationMs: number,
    retryStrategy: RetryStrategy,
  ): Promise<void> {
    switch (result.status) {
      case 'success':
        this.logger.info('Job completed successfully', {
          jobId: job.id,
          durationMs,
        })
        await this.markCompleted(job.id)
        break

      case 'skipped':
        this.logger.info('Job skipped', {
          jobId: job.id,
          reason: result.reason,
        })
        await this.markCompleted(job.id)
        break

      case 'failed':
        this.logger.warn('Job failed', {
          jobId: job.id,
          reason: result.reason,
          retryable: result.retryable,
        })
        await this.markFailedWithRetry(
          job,
          result.reason,
          result.retryable,
          retryStrategy,
        )
        break
    }
  }

  /**
   * Handle unexpected errors during job execution
   */
  private async handleError(
    job: ClaimedJob,
    error: unknown,
    retryStrategy: RetryStrategy,
  ): Promise<void> {
    const errorMessage = error instanceof Error ? error.message : String(error)
    const shouldRetry =
      error instanceof Error && retryStrategy.shouldRetry(job.attempts, error)

    await this.markFailedWithRetry(job, errorMessage, shouldRetry, retryStrategy)
  }

  /**
   * Mark job as completed successfully
   */
  private async markCompleted(jobId: string): Promise<void> {
    const supabase = db()

    try {
      const { error } = await supabase
        .from('background_jobs')
        .update({
          status: JobStatus.COMPLETED,
          processed_at: new Date().toISOString(),
          locked_at: null,
          locked_by: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', jobId)

      if (error) {
        throw error
      }
    } catch (error) {
      this.logger.error('Failed to mark job as completed', {
        jobId,
        error,
      })
    }
  }

  /**
   * Mark job as failed, with retry logic
   */
  private async markFailedWithRetry(
    job: ClaimedJob,
    errorMessage: string,
    retryable: boolean,
    retryStrategy: RetryStrategy,
  ): Promise<void> {
    const shouldRetry = retryable && job.attempts < retryStrategy.getMaxAttempts()
    const supabase = db()

    if (shouldRetry) {
      const delayMs = retryStrategy.getDelayMs(job.attempts)
      const runAt = new Date(Date.now() + delayMs)

      this.logger.info('Job will retry', {
        jobId: job.id,
        attempt: job.attempts,
        maxAttempts: retryStrategy.getMaxAttempts(),
        delayMs,
        runAt,
      })

      try {
        const { error } = await supabase
          .from('background_jobs')
          .update({
            status: JobStatus.PENDING,
            last_error: errorMessage,
            run_at: runAt.toISOString(),
            locked_at: null,
            locked_by: null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', job.id)

        if (error) {
          throw error
        }
      } catch (error) {
        this.logger.error('Failed to schedule job retry', {
          jobId: job.id,
          error,
        })
      }
    } else {
      await this.markFailed(job.id, errorMessage, retryable)
    }
  }

  /**
   * Mark job as permanently failed
   */
  private async markFailed(
    jobId: string,
    errorMessage: string,
    retryable: boolean,
  ): Promise<void> {
    const supabase = db()

    this.logger.error('Job permanently failed', {
      jobId,
      errorMessage,
      retryable,
    })

    try {
      const { error } = await supabase
        .from('background_jobs')
        .update({
          status: JobStatus.FAILED,
          last_error: errorMessage,
          processed_at: new Date().toISOString(),
          locked_at: null,
          locked_by: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', jobId)

      if (error) {
        throw error
      }
    } catch (error) {
      this.logger.error('Failed to mark job as failed', {
        jobId,
        error,
      })
    }
  }
}
