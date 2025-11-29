/**
 * Exponential backoff with jitter
 *
 * Implements AWS-style capped exponential backoff with jitter to prevent
 * the thundering herd problem when multiple clients retry simultaneously.
 *
 * @see https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/
 * @see https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/
 */

import { BACKOFF_DEFAULTS } from './constants'

/**
 * Configuration options for backoff calculation
 */
export interface BackoffOptions {
  /** Base delay in milliseconds (default: 1000) */
  baseMs?: number
  /** Maximum delay cap in milliseconds (default: 30000) */
  maxMs?: number
  /** Jitter factor 0-1, where 0.3 = 30% randomness (default: 0.3) */
  jitter?: number
}

/**
 * Calculates exponential backoff delay with jitter
 *
 * Formula: delay = min(maxMs, baseMs * 2^attempt) + random(0, delay * jitter)
 *
 * The jitter prevents the "thundering herd" problem where many clients
 * that failed at the same time would all retry at the same time.
 *
 * @param attempt - Zero-based attempt number (0 = first retry)
 * @param options - Optional configuration
 * @returns Delay in milliseconds before next retry
 *
 * @example
 * ```ts
 * // Default behavior: 1s, 2s, 4s, 8s, 16s, 30s (capped), 30s...
 * calculateBackoff(0) // ~1000-1300ms (with jitter)
 * calculateBackoff(1) // ~2000-2600ms
 * calculateBackoff(2) // ~4000-5200ms
 * calculateBackoff(5) // ~30000ms (capped at max)
 *
 * // Custom configuration
 * calculateBackoff(0, { baseMs: 500, maxMs: 10000, jitter: 0.5 })
 * ```
 */
export function calculateBackoff(attempt: number, options?: BackoffOptions): number {
  const {
    baseMs = BACKOFF_DEFAULTS.BASE_MS,
    maxMs = BACKOFF_DEFAULTS.MAX_MS,
    jitter = BACKOFF_DEFAULTS.JITTER,
  } = options ?? {}

  // Exponential delay: base * 2^attempt
  const exponentialDelay = baseMs * Math.pow(2, attempt)

  // Cap at maximum
  const cappedDelay = Math.min(maxMs, exponentialDelay)

  // Add jitter: random value between 0 and (delay * jitter)
  const jitterAmount = Math.random() * cappedDelay * jitter

  return Math.floor(cappedDelay + jitterAmount)
}

/**
 * Calculates backoff respecting Retry-After header if present
 *
 * If a Retry-After value is provided (from 429 response), uses that
 * instead of calculated backoff. Otherwise falls back to exponential backoff.
 *
 * @param attempt - Zero-based attempt number
 * @param retryAfterMs - Optional Retry-After header value in milliseconds
 * @param options - Optional backoff configuration
 * @returns Delay in milliseconds before next retry
 *
 * @example
 * ```ts
 * // 429 response with Retry-After: 60
 * calculateBackoffWithRetryAfter(0, 60000) // 60000ms (uses Retry-After)
 *
 * // No Retry-After, use exponential backoff
 * calculateBackoffWithRetryAfter(2, undefined) // ~4000-5200ms
 * ```
 */
export function calculateBackoffWithRetryAfter(
  attempt: number,
  retryAfterMs?: number,
  options?: BackoffOptions
): number {
  // If Retry-After is provided and reasonable, use it
  if (retryAfterMs !== undefined && retryAfterMs > 0) {
    const maxMs = options?.maxMs ?? BACKOFF_DEFAULTS.MAX_MS

    // Cap retry-after to our maximum to prevent unreasonably long waits
    return Math.min(retryAfterMs, maxMs * 2)
  }

  // Fall back to calculated exponential backoff
  return calculateBackoff(attempt, options)
}

/**
 * Creates an async delay function for use in retry loops
 *
 * @param ms - Milliseconds to delay
 * @returns Promise that resolves after delay
 *
 * @example
 * ```ts
 * for (let attempt = 0; attempt < maxAttempts; attempt++) {
 *   try {
 *     return await operation()
 *   } catch (error) {
 *     if (attempt < maxAttempts - 1) {
 *       await delay(calculateBackoff(attempt))
 *     }
 *   }
 * }
 * ```
 */
export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Generates a sequence of backoff delays for preview/testing
 *
 * @param maxAttempts - Number of attempts to generate
 * @param options - Optional backoff configuration
 * @returns Array of delay values (without jitter for determinism)
 *
 * @example
 * ```ts
 * getBackoffSequence(5)
 * // [1000, 2000, 4000, 8000, 16000]
 *
 * getBackoffSequence(5, { baseMs: 500, maxMs: 5000 })
 * // [500, 1000, 2000, 4000, 5000]
 * ```
 */
export function getBackoffSequence(
  maxAttempts: number,
  options?: Omit<BackoffOptions, 'jitter'>
): number[] {
  const { baseMs = BACKOFF_DEFAULTS.BASE_MS, maxMs = BACKOFF_DEFAULTS.MAX_MS } = options ?? {}

  return Array.from({ length: maxAttempts }, (_, attempt) => {
    const exponentialDelay = baseMs * Math.pow(2, attempt)
    return Math.min(maxMs, exponentialDelay)
  })
}
