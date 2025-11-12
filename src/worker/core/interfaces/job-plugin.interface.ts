import type { Database } from '@/lib/db/database.types'
import type { Logger } from './logger.interface'
import type { RetryStrategy } from './retry-strategy.interface'
import type { RateLimiter } from './rate-limiter.interface'

type BackgroundJobType = Database['public']['Enums']['background_job_type']

/**
 * Result of a job execution
 */
export type JobResult<TData = unknown> =
  | { status: 'success'; data?: TData }
  | { status: 'failed'; reason: string; retryable: boolean }
  | { status: 'skipped'; reason: string }

/**
 * Health status of a plugin
 */
export interface HealthStatus {
  healthy: boolean
  message?: string
  details?: Record<string, unknown>
}

/**
 * Base execution context available to all job handlers
 */
export interface JobExecutionContext {
  jobId: string
  workerId: string
  attempt: number
  logger: Logger
  signal: AbortSignal
}

/**
 * Extended context for jobs that require rate limiting
 */
export interface RateLimitedJobContext extends JobExecutionContext {
  rateLimiter: RateLimiter
}

/**
 * Plugin configuration defining execution behavior
 */
export interface JobPluginConfig {
  maxConcurrency: number
  timeoutMs: number
  retryStrategy: RetryStrategy
  rateLimiter?: RateLimiter
  requiredCapabilities?: string[]
}

/**
 * Plugin interface for job handlers
 *
 * Plugins are self-contained modules that handle specific job types.
 * They define their own configuration, dependencies, and execution logic.
 *
 * @template TPayload - The job payload type
 * @template TResult - The job result data type
 */
export interface JobPlugin<TPayload = unknown, TResult = unknown> {
  /** Job type this plugin handles */
  readonly type: BackgroundJobType

  /** Human-readable name */
  readonly name: string

  /** Plugin version for tracking */
  readonly version: string

  /**
   * Execute the job with the given payload
   *
   * @param payload - Job-specific data
   * @param context - Execution context with logger, worker ID, etc.
   * @returns Result indicating success, failure, or skip
   */
  execute(
    payload: TPayload,
    context: JobExecutionContext
  ): Promise<JobResult<TResult>>

  /**
   * Get plugin configuration
   * Defines concurrency limits, timeouts, retry behavior, etc.
   */
  getConfig(): JobPluginConfig

  /**
   * Optional lifecycle hook called when plugin is registered
   * Use for initialization, validation, etc.
   */
  onRegister?(): Promise<void>

  /**
   * Optional lifecycle hook called when worker shuts down
   * Use for cleanup, flushing buffers, etc.
   */
  onUnregister?(): Promise<void>

  /**
   * Optional health check for monitoring
   * Called periodically to verify plugin health
   */
  healthCheck?(): Promise<HealthStatus>
}
