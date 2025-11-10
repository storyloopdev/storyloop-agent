import { RetryStrategy, classifyError } from '../core/interfaces'

/**
 * Exponential backoff retry strategy
 *
 * Implements exponential backoff with configurable base delay and max attempts.
 * Example: baseDelay=1000ms → attempt delays: 1s, 2s, 4s, 8s...
 *
 * This strategy is ideal for handling transient failures like network issues,
 * rate limits, and temporary service unavailability.
 */
export class ExponentialBackoffRetry implements RetryStrategy {
  constructor(
    private readonly baseDelayMs: number = 1000,
    private readonly maxDelayMs: number = 60000,
    private readonly maxAttempts: number = 3,
  ) {
    if (baseDelayMs <= 0) {
      throw new Error('baseDelayMs must be positive')
    }
    if (maxAttempts < 0) {
      throw new Error('maxAttempts must be non-negative')
    }
  }

  shouldRetry(attempt: number, error: Error): boolean {
    // Exceeded max attempts
    if (attempt >= this.maxAttempts) {
      return false
    }

    // Check if error is retryable
    const classification = classifyError(error)
    return classification.retryable
  }

  getDelayMs(attempt: number): number {
    // Calculate exponential backoff: baseDelay * 2^attempt
    const pow = Math.min(this.maxDelayMs, this.baseDelayMs * Math.pow(2, attempt))

    // Add jitter (up to 20% of delay) to reduce thundering herd
    const jitter = Math.floor(Math.random() * 0.2 * pow)

    return pow + jitter
  }

  getMaxAttempts(): number {
    return this.maxAttempts
  }
}
