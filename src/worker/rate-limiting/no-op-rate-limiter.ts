import { RateLimiter, RateLimiterStatus } from '../core/interfaces'

/**
 * No-op rate limiter that never throttles
 *
 * Used for jobs that don't require rate limiting (e.g., ADO sync, database operations).
 * Allows code to depend on RateLimiter interface without actual rate limiting overhead.
 */
export class NoOpRateLimiter implements RateLimiter {
  async checkLimit(_estimatedCost: number): Promise<number> {
    // Never throttle - always ready immediately
    return 0
  }

  recordUsage(_actualCost: number): void {
    // No-op
  }

  getStatus(): RateLimiterStatus {
    return {
      tokensAvailable: Infinity,
      tokensMax: Infinity,
      requestsAvailable: Infinity,
      requestsMax: Infinity,
      hourlyCost: '$0.00',
      hourlyCostMax: Infinity,
      utilizationPercent: 0,
    }
  }
}
