import { RateLimiter, RateLimiterStatus } from '../core/interfaces'

/**
 * Rate Limiter for OpenAI API Calls
 *
 * Implements token bucket algorithm to control:
 * - Requests per minute
 * - Estimated tokens per minute
 * - Cost per hour
 *
 * Prevents exceeding Azure OpenAI quota and budget limits
 */

export interface OpenAIRateLimiterConfig {
  maxTokensPerMinute: number
  maxRequestsPerMinute: number
  maxCostPerHour: number // in USD
  tokenCostPer1k: number // cost per 1000 tokens (input + output)
}

interface TokenBucket {
  tokens: number
  lastRefill: number
}

export class OpenAIRateLimiter implements RateLimiter {
  private config: OpenAIRateLimiterConfig
  private tokenBucket: TokenBucket
  private requestBucket: TokenBucket
  private hourlySpend: { timestamp: number; cost: number }[]
  private mutex: Promise<void> = Promise.resolve()

  constructor(config: Partial<OpenAIRateLimiterConfig> = {}) {
    this.config = {
      maxTokensPerMinute: config.maxTokensPerMinute || 90000, // Azure default for GPT-4
      maxRequestsPerMinute: config.maxRequestsPerMinute || 60,
      maxCostPerHour: config.maxCostPerHour || 5.0, // $5/hour safety limit
      tokenCostPer1k: config.tokenCostPer1k || 0.06, // GPT-4 average (input+output)
    }

    this.tokenBucket = {
      tokens: this.config.maxTokensPerMinute,
      lastRefill: Date.now(),
    }

    this.requestBucket = {
      tokens: this.config.maxRequestsPerMinute,
      lastRefill: Date.now(),
    }

    this.hourlySpend = []
  }

  /**
   * Check if we can make a request with estimated token count
   * Returns wait time in ms if rate limited, or 0 if allowed
   */
  async checkLimit(estimatedTokens: number): Promise<number> {
    return this.withMutex(async () => {
      this.refillBuckets()
      this.pruneHourlySpend()

      // Check request rate limit
      if (this.requestBucket.tokens < 1) {
        const waitMs = this.waitFor(this.requestBucket, this.config.maxRequestsPerMinute, 1)
        return waitMs
      }

      // Check token rate limit
      if (this.tokenBucket.tokens < estimatedTokens) {
        const waitMs = this.waitFor(this.tokenBucket, this.config.maxTokensPerMinute, estimatedTokens)
        return waitMs
      }

      // Check hourly cost limit
      const estimatedCost = (estimatedTokens / 1000) * this.config.tokenCostPer1k
      const currentHourlyCost = this.hourlySpend.reduce((sum, entry) => sum + entry.cost, 0)

      if (currentHourlyCost + estimatedCost > this.config.maxCostPerHour) {
        // Wait until oldest spend record expires
        const oldestEntry = this.hourlySpend[0]
        if (oldestEntry) {
          const waitMs = Math.max(0, 3600000 - (Date.now() - oldestEntry.timestamp))
          return waitMs
        }
      }

      return 0 // Allowed
    })
  }

  /**
   * Record actual token usage after API call
   * Uses async mutex for concurrency safety (fire-and-forget to maintain sync interface)
   */
  recordUsage(actualTokens: number): void {
    // Use async mutex but don't await to maintain synchronous interface
    // This is safe because recordUsage is called after checkLimit succeeds
    this.withMutex(async () => {
      this.tokenBucket.tokens = Math.max(0, this.tokenBucket.tokens - actualTokens)
      this.requestBucket.tokens = Math.max(0, this.requestBucket.tokens - 1)

      const cost = (actualTokens / 1000) * this.config.tokenCostPer1k
      this.hourlySpend.push({
        timestamp: Date.now(),
        cost,
      })
    }).catch(() => {
      // Ignore errors - rate limiting is best-effort
    })
  }

  /**
   * Execute a function with mutex protection for concurrency safety
   */
  private async withMutex<T>(fn: () => T | Promise<T>): Promise<T> {
    const currentMutex = this.mutex
    let releaseMutex: () => void
    this.mutex = new Promise((resolve) => {
      releaseMutex = resolve
    })
    await currentMutex
    try {
      return await fn()
    } finally {
      releaseMutex!()
    }
  }

  /**
   * Estimate tokens for a suggestion scoring request
   */
  estimateTokens(title: string, description: string, acceptanceCriteria: string): number {
    // Rough estimation: ~4 chars per token
    const inputChars = title.length + description.length + acceptanceCriteria.length
    const inputTokens = Math.ceil(inputChars / 4)

    // System prompt + rules ~500 tokens
    const systemTokens = 500

    // Expected output ~300 tokens (JSON response)
    const outputTokens = 300

    return inputTokens + systemTokens + outputTokens
  }

  /**
   * Get current rate limit status
   */
  getStatus(): RateLimiterStatus {
    this.refillBuckets()
    this.pruneHourlySpend()

    const currentHourlyCost = this.hourlySpend.reduce((sum, entry) => sum + entry.cost, 0)

    return {
      tokensAvailable: Math.floor(this.tokenBucket.tokens),
      tokensMax: this.config.maxTokensPerMinute,
      requestsAvailable: Math.floor(this.requestBucket.tokens),
      requestsMax: this.config.maxRequestsPerMinute,
      hourlyCost: currentHourlyCost.toFixed(4),
      hourlyCostMax: this.config.maxCostPerHour,
      utilizationPercent: this.config.maxCostPerHour > 0
        ? Math.round((currentHourlyCost / this.config.maxCostPerHour) * 100)
        : 0,
    }
  }

  private refillBuckets() {
    const now = Date.now()

    // Refill token bucket (per minute)
    const tokenElapsedMs = now - this.tokenBucket.lastRefill
    const tokenRefillAmount = (tokenElapsedMs / 60000) * this.config.maxTokensPerMinute
    this.tokenBucket.tokens = Math.min(
      this.config.maxTokensPerMinute,
      this.tokenBucket.tokens + tokenRefillAmount
    )
    this.tokenBucket.lastRefill = now

    // Refill request bucket (per minute)
    const requestElapsedMs = now - this.requestBucket.lastRefill
    const requestRefillAmount = (requestElapsedMs / 60000) * this.config.maxRequestsPerMinute
    this.requestBucket.tokens = Math.min(
      this.config.maxRequestsPerMinute,
      this.requestBucket.tokens + requestRefillAmount
    )
    this.requestBucket.lastRefill = now
  }

  /**
   * Calculate wait time needed for a bucket to have required tokens
   * @param bucket - The token bucket to check
   * @param maxPerMinute - Maximum tokens/requests per minute
   * @param required - Number of tokens/requests required
   * @returns Wait time in milliseconds
   */
  private waitFor(bucket: TokenBucket, maxPerMinute: number, required: number): number {
    const refillPerMs = maxPerMinute / 60000 // tokens per ms
    const deficit = Math.max(0, required - bucket.tokens)
    if (deficit <= 0) {
      return 0
    }
    return Math.ceil(deficit / refillPerMs)
  }

  private pruneHourlySpend() {
    const oneHourAgo = Date.now() - 3600000
    this.hourlySpend = this.hourlySpend.filter((entry) => entry.timestamp > oneHourAgo)
  }
}
