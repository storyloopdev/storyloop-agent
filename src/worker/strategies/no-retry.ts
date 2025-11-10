import { RetryStrategy } from '../core/interfaces'

/**
 * No retry strategy
 *
 * Never retries failed jobs. Useful for jobs where failures are permanent
 * or where retry logic is handled at a higher level.
 */
export class NoRetry implements RetryStrategy {
  shouldRetry(_attempt: number, _error: Error): boolean {
    return false
  }

  getDelayMs(_attempt: number): number {
    return 0
  }

  getMaxAttempts(): number {
    return 0
  }
}
