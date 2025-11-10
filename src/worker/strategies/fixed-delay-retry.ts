import { RetryStrategy, classifyError } from '../core/interfaces'

/**
 * Fixed delay retry strategy
 *
 * Retries with a constant delay between attempts.
 * Simpler than exponential backoff but may be more predictable for certain workloads.
 */
export class FixedDelayRetry implements RetryStrategy {
  constructor(
    private readonly delayMs: number = 5000,
    private readonly maxAttempts: number = 3,
  ) {
    if (delayMs <= 0) {
      throw new Error('delayMs must be positive')
    }
    if (maxAttempts < 0) {
      throw new Error('maxAttempts must be non-negative')
    }
  }

  shouldRetry(attempt: number, error: Error): boolean {
    if (attempt >= this.maxAttempts) {
      return false
    }

    const classification = classifyError(error)
    return classification.retryable
  }

  getDelayMs(_attempt: number): number {
    return this.delayMs
  }

  getMaxAttempts(): number {
    return this.maxAttempts
  }
}
