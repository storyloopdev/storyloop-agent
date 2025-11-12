import type { Database } from '@/lib/db/database.types'
import {
  JobPlugin,
  JobResult,
  RateLimitedJobContext,
  JobPluginConfig,
  HealthStatus,
} from '@/worker/core/interfaces'
import { RateLimiter } from '@/worker/core/interfaces'
import { RetryStrategy } from '@/worker/core/interfaces'

type BackgroundJobType = Database['public']['Enums']['background_job_type']
import {
  processSuggestionJob,
  type SuggestionJobPayload,
  type SuggestionJobResult,
  type SuggestionRateLimiter,
} from '@shared/jobs/suggestion.service'
import { OpenAIRateLimiter } from '@/worker/rate-limiting'

/**
 * Clarity Suggestion Plugin
 *
 * Generates AI-powered suggestions for work items with low clarity scores.
 * Uses Azure OpenAI to improve title, description, and acceptance criteria.
 */
export class ClaritySuggestionPlugin implements JobPlugin<SuggestionJobPayload, { suggestionId: string }> {
  readonly type = 'CLARITY_SUGGESTION' as BackgroundJobType
  readonly name = 'clarity-suggestion'
  readonly version = '1.0.0'

  constructor(
    private readonly rateLimiter: RateLimiter,
    private readonly retryStrategy: RetryStrategy,
    private readonly maxConcurrency: number = 3,
    private readonly timeoutMs: number = 300_000, // 5 minutes
  ) {}

  async execute(
    payload: unknown,
    context: RateLimitedJobContext
  ): Promise<JobResult<{ suggestionId: string }>> {
    // Validate payload
    if (!this.isValidPayload(payload)) {
      return {
        status: 'failed',
        reason: 'Invalid payload: missing candidateId',
        retryable: false,
      }
    }

    const suggestionPayload = payload as SuggestionJobPayload

    // Adapt context logger to suggestion service logger format
    const logger = (level: 'debug' | 'info' | 'warn' | 'error', message: string, meta?: Record<string, unknown>) => {
      context.logger[level](message, meta)
    }

    // Adapt rate limiter to suggestion service interface
    const rateLimiter = this.adaptRateLimiter()

    // Execute suggestion job
    try {
      const result: SuggestionJobResult = await processSuggestionJob(suggestionPayload, {
        logger,
        workerId: context.workerId,
        generateClarityIfMissing: true,
        rateLimiter,
      })

      // Map result to JobResult
      switch (result.status) {
        case 'created':
          return {
            status: 'success',
            data: { suggestionId: result.suggestionId },
          }
        case 'skipped':
          return {
            status: 'skipped',
            reason: result.reason,
          }
        case 'missing':
          return {
            status: 'failed',
            reason: result.reason,
            retryable: false, // Missing data is not retryable
          }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error)
      context.logger.error('Suggestion job failed', { error: errorMessage })

      return {
        status: 'failed',
        reason: errorMessage,
        retryable: true, // Most errors are transient
      }
    }
  }

  getConfig(): JobPluginConfig {
    return {
      maxConcurrency: this.maxConcurrency,
      timeoutMs: this.timeoutMs,
      retryStrategy: this.retryStrategy,
      rateLimiter: this.rateLimiter,
      requiredCapabilities: ['openai-access'],
    }
  }

  async healthCheck(): Promise<HealthStatus> {
    const status = this.rateLimiter.getStatus()

    return {
      healthy: status.utilizationPercent < 90,
      message: `Rate limit utilization: ${status.utilizationPercent}%`,
      details: {
        tokensAvailable: status.tokensAvailable,
        tokensMax: status.tokensMax,
        hourlyCost: status.hourlyCost,
        hourlyCostMax: status.hourlyCostMax,
      },
    }
  }

  /**
   * Type guard for payload validation
   */
  private isValidPayload(payload: unknown): payload is SuggestionJobPayload {
    return (
      typeof payload === 'object' &&
      payload !== null &&
      'candidateId' in payload &&
      typeof (payload as SuggestionJobPayload).candidateId === 'string'
    )
  }

  /**
   * Adapt our RateLimiter interface to SuggestionRateLimiter interface
   */
  private adaptRateLimiter(): SuggestionRateLimiter {
    const rateLimiter = this.rateLimiter

    // If it's already an OpenAI rate limiter, it has estimateTokens
    if (rateLimiter instanceof OpenAIRateLimiter) {
      return {
        estimateTokens: (title, description, acceptanceCriteria) =>
          rateLimiter.estimateTokens(title, description, acceptanceCriteria),
        checkLimit: (tokens) => rateLimiter.checkLimit(tokens),
        recordUsage: (tokens) => rateLimiter.recordUsage(tokens),
        getStatus: () => rateLimiter.getStatus(),
      }
    }

    // Fallback adapter for generic rate limiters
    return {
      estimateTokens: (title, description, acceptanceCriteria) => {
        // Rough estimation: ~4 chars per token
        const inputChars = title.length + description.length + acceptanceCriteria.length
        return Math.ceil(inputChars / 4) + 500 + 300 // input + system + output
      },
      checkLimit: (tokens) => rateLimiter.checkLimit(tokens),
      recordUsage: (tokens) => rateLimiter.recordUsage(tokens),
      getStatus: () => rateLimiter.getStatus(),
    }
  }
}
