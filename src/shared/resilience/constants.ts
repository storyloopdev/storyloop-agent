/**
 * Resilience pattern constants
 *
 * Sensible defaults based on industry patterns:
 * - AWS SDK retry behavior
 * - Resilience4j circuit breaker
 * - Polly transient error handling
 */

/**
 * Circuit breaker configuration defaults
 *
 * Based on Resilience4j patterns:
 * - FAILURE_THRESHOLD: consecutive failures to trip circuit open
 * - RECOVERY_TIMEOUT_MS: time before testing if service recovered (half-open)
 * - HALF_OPEN_SUCCESS_THRESHOLD: successes needed to close circuit
 */
export const CIRCUIT_DEFAULTS = {
  /** Consecutive failures before circuit opens */
  FAILURE_THRESHOLD: 5,
  /** Milliseconds before attempting recovery (half-open state) */
  RECOVERY_TIMEOUT_MS: 60_000,
  /** Successful calls in half-open state to close circuit */
  HALF_OPEN_SUCCESS_THRESHOLD: 2,
} as const

/**
 * Exponential backoff configuration defaults
 *
 * Based on AWS SDK patterns:
 * - Capped exponential: min(cap, base * 2^attempt)
 * - Jitter: randomness to prevent thundering herd
 *
 * @see https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/
 */
export const BACKOFF_DEFAULTS = {
  /** Initial delay in milliseconds */
  BASE_MS: 1_000,
  /** Maximum delay cap in milliseconds */
  MAX_MS: 30_000,
  /** Jitter factor (0.3 = 30% randomness) */
  JITTER: 0.3,
} as const

/**
 * Service types that can be monitored
 */
export type ServiceType = 'azure_devops' | 'azure_openai'

/**
 * Health states for circuit breaker
 *
 * Maps to traditional circuit breaker states:
 * - healthy = CLOSED (normal operation)
 * - degraded = HALF_OPEN (testing recovery)
 * - unavailable = OPEN (failing, rejecting requests)
 */
export type HealthState = 'healthy' | 'degraded' | 'unavailable'

/**
 * Worker types in the agent system
 */
export type WorkerType = 'fetcher' | 'suggestion' | 'apply' | 'logger' | 'maintain'

/**
 * Maps workers to their required external services
 *
 * Used to:
 * - Prevent enabling workers when services not configured
 * - Auto-disable workers when service circuit opens
 */
export const WORKER_DEPENDENCIES: Record<WorkerType, ServiceType[]> = {
  fetcher: ['azure_devops'],
  suggestion: ['azure_openai'],
  apply: ['azure_devops'],
  logger: [],
  maintain: [],
}
