import { randomUUID } from 'crypto'
import type { Database } from '@/lib/db/database.types'
import { workerEnv } from '@shared/env'

type AgentType = Database['public']['Enums']['agent_type']
type BackgroundJobType = Database['public']['Enums']['background_job_type']

const VALID_JOB_TYPES: BackgroundJobType[] = ['CLARITY_SUGGESTION', 'ADO_SYNC', 'CONSENSUS_EVALUATION']

/**
 * Worker configuration with validated environment variables
 *
 * Provides type-safe access to worker configuration and eliminates magic numbers
 * scattered throughout the codebase.
 */
export class WorkerConfig {
  /** Unique identifier for this worker instance */
  readonly workerId: string

  /** Job types this worker can process */
  readonly workerTypes: BackgroundJobType[]

  /** Primary agent type for registration */
  readonly agentType: AgentType

  /** How often to poll for new jobs (ms) */
  readonly pollIntervalMs: number

  /** Job lock timeout for crash recovery (ms) */
  readonly lockTimeoutMs: number

  /** Max concurrent jobs to process */
  readonly maxConcurrentJobs: number

  /** Graceful shutdown wait period (ms) */
  readonly shutdownGracePeriodMs: number

  /** Heartbeat interval (ms) */
  readonly heartbeatIntervalMs: number

  /** Configuration polling interval (ms) */
  readonly configPollIntervalMs: number

  /** HTTP health check server port */
  readonly healthPort: number

  /** OpenAI rate limit configuration */
  readonly rateLimitConfig: RateLimitConfig

  constructor(env: typeof workerEnv & { WORKER_TYPES?: string; MAX_CONCURRENT_JOBS?: string; HEALTH_PORT?: string } = process.env as unknown as typeof workerEnv & { WORKER_TYPES?: string; MAX_CONCURRENT_JOBS?: string; HEALTH_PORT?: string }) {
    // Worker identity
    this.workerId = env.WORKER_ID || `worker-${randomUUID().slice(0, 8)}`

    // Parse worker types from comma-separated list
    const workerTypesEnv = process.env.WORKER_TYPES || 'CLARITY_SUGGESTION'
    this.workerTypes = workerTypesEnv
      .split(',')
      .map(t => t.trim())
      .filter(t => VALID_JOB_TYPES.includes(t as BackgroundJobType))
      .map(t => t as BackgroundJobType)

    if (this.workerTypes.length === 0) {
      throw new Error(`Invalid WORKER_TYPES: ${workerTypesEnv}. Must be one of: ${VALID_JOB_TYPES.join(', ')}`)
    }

    // Determine primary agent type (first in list)
    this.agentType = this.workerTypes[0] === 'ADO_SYNC'
      ? 'ADO_SYNC' as AgentType
      : 'CLARITY_SUGGESTION' as AgentType

    // Polling and concurrency
    this.pollIntervalMs = env.POLL_INTERVAL_MS
    this.lockTimeoutMs = env.LOCK_TIMEOUT_MS
    this.maxConcurrentJobs = process.env.MAX_CONCURRENT_JOBS
      ? parseInt(process.env.MAX_CONCURRENT_JOBS, 10)
      : 3

    if (this.maxConcurrentJobs < 1 || this.maxConcurrentJobs > 20) {
      throw new Error(`MAX_CONCURRENT_JOBS must be between 1 and 20, got: ${this.maxConcurrentJobs}`)
    }

    // Lifecycle timing
    this.shutdownGracePeriodMs = 30_000
    this.heartbeatIntervalMs = 30_000
    this.configPollIntervalMs = 30_000

    // Health check
    this.healthPort = process.env.HEALTH_PORT
      ? parseInt(process.env.HEALTH_PORT, 10)
      : 3001

    // Rate limiting configuration
    this.rateLimitConfig = {
      maxTokensPerMinute: env.OPENAI_MAX_TOKENS_PER_MINUTE,
      maxRequestsPerMinute: env.OPENAI_MAX_REQUESTS_PER_MINUTE,
      maxCostPerHour: env.OPENAI_MAX_COST_PER_HOUR,
      tokenCostPer1k: env.OPENAI_TOKEN_COST_PER_1K,
    }
  }

  /**
   * Check if this worker handles a specific job type
   */
  canHandle(jobType: BackgroundJobType): boolean {
    return this.workerTypes.includes(jobType)
  }

  /**
   * Get human-readable summary of configuration
   */
  toString(): string {
    return [
      `Worker ${this.workerId}`,
      `Types: ${this.workerTypes.join(', ')}`,
      `Agent: ${this.agentType}`,
      `Concurrency: ${this.maxConcurrentJobs}`,
      `Poll: ${this.pollIntervalMs}ms`,
    ].join(' | ')
  }
}

/**
 * Rate limiter configuration
 */
export interface RateLimitConfig {
  maxTokensPerMinute: number
  maxRequestsPerMinute: number
  maxCostPerHour: number
  tokenCostPer1k: number
}
