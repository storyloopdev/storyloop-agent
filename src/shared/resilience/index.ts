/**
 * Resilience patterns for external service integration
 *
 * Provides utilities for handling failures gracefully:
 * - Error classification (permanent vs transient)
 * - Exponential backoff with jitter
 * - Circuit breaker constants
 *
 * Based on industry patterns from:
 * - AWS SDK retry behavior
 * - Resilience4j circuit breaker
 * - Polly transient error handling
 */

// Constants and types
export {
  CIRCUIT_DEFAULTS,
  BACKOFF_DEFAULTS,
  WORKER_DEPENDENCIES,
} from './constants'
export type { ServiceType, HealthState, WorkerType } from './constants'

// Error classification
export {
  classifyHttpError,
  classifyNetworkError,
  classifyError,
  isPermanentError,
  isTransientError,
} from './error-classifier'
export type { ErrorClassification, ClassifiedError } from './error-classifier'

// Backoff utilities
export {
  calculateBackoff,
  calculateBackoffWithRetryAfter,
  delay,
  getBackoffSequence,
} from './backoff'
export type { BackoffOptions } from './backoff'
