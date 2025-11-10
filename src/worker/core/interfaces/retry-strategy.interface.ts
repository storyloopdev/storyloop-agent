/**
 * Retry strategy interface for job failure handling
 *
 * Retry strategies determine whether and when to retry failed jobs.
 * Different strategies can implement different backoff algorithms (exponential, linear, etc.)
 */
export interface RetryStrategy {
  /**
   * Determine if a job should be retried after failure
   *
   * @param attempt - Current attempt number (1-indexed)
   * @param error - The error that caused the failure
   * @returns true if should retry, false if should mark as permanently failed
   */
  shouldRetry(attempt: number, error: Error): boolean

  /**
   * Calculate delay before next retry attempt
   *
   * @param attempt - Current attempt number (1-indexed)
   * @returns Delay in milliseconds before next retry
   */
  getDelayMs(attempt: number): number

  /**
   * Get maximum number of retry attempts
   *
   * @returns Max attempts (e.g., 3 means: 1 initial + 3 retries = 4 total runs)
   */
  getMaxAttempts(): number
}

/**
 * Helper type for classifying errors
 */
export type ErrorClassification =
  | { retryable: true }
  | { retryable: false; reason: string }

/**
 * Classify an error to determine retry behavior
 *
 * @param error - The error to classify
 * @returns Classification indicating if error is retryable
 */
export function classifyError(error: Error): ErrorClassification {
  // Network errors are usually transient and retryable
  if (error.message.includes('ECONNREFUSED') || error.message.includes('ETIMEDOUT')) {
    return { retryable: true }
  }

  // Rate limit errors should be retried after backoff
  if (error.message.includes('rate limit') || error.message.includes('429')) {
    return { retryable: true }
  }

  // Validation errors are permanent
  if (error.message.includes('not found') || error.message.includes('invalid')) {
    return { retryable: false, reason: 'Validation error' }
  }

  // Authentication errors are permanent
  if (error.message.includes('401') || error.message.includes('403')) {
    return { retryable: false, reason: 'Authentication error' }
  }

  // Default: retry unknown errors
  return { retryable: true }
}
