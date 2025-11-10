/**
 * Rate limiter status information
 */
export interface RateLimiterStatus {
  tokensAvailable: number
  tokensMax: number
  requestsAvailable: number
  requestsMax: number
  hourlyCost: string
  hourlyCostMax: number
  utilizationPercent: number
}

/**
 * Rate limiter interface for controlling API request rates
 *
 * Rate limiters prevent exceeding API quotas and control costs.
 * Different implementations can enforce different strategies (token bucket, leaky bucket, etc.)
 */
export interface RateLimiter {
  /**
   * Check if a request with estimated cost can proceed
   *
   * @param estimatedCost - Estimated cost in tokens or units
   * @returns Wait time in milliseconds (0 if can proceed immediately)
   */
  checkLimit(estimatedCost: number): Promise<number>

  /**
   * Record actual usage after a request completes
   *
   * @param actualCost - Actual cost in tokens or units
   */
  recordUsage(actualCost: number): void

  /**
   * Get current rate limiter status for monitoring
   */
  getStatus(): RateLimiterStatus
}
