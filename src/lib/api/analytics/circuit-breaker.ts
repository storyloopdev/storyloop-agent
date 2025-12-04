/**
 * Circuit Breaker for Tinybird API
 *
 * Prevents hammering the API when rate-limited (429).
 * States:
 * - closed: Normal operation, requests go through
 * - open: Rate limit detected, fail fast without making requests
 * - half-open: Cooldown passed, allow one test request
 */

import 'server-only'

type CircuitState = 'closed' | 'open' | 'half-open'

let state: CircuitState = 'closed'
let lastFailure: number = 0

// 1 minute cooldown when rate-limited
const COOLDOWN_MS = 60_000

/**
 * Check if the circuit is open (should skip API calls)
 */
export function isCircuitOpen(): boolean {
  if (state === 'closed') return false

  // Check if cooldown has passed
  if (Date.now() - lastFailure > COOLDOWN_MS) {
    state = 'half-open'
    return false // Allow one request through
  }

  return true // Still in cooldown
}

/**
 * Record a successful API call - closes the circuit
 */
export function recordSuccess(): void {
  state = 'closed'
}

/**
 * Record a failed API call - opens circuit on 429
 */
export function recordFailure(status: number): void {
  if (status === 429) {
    state = 'open'
    lastFailure = Date.now()
  }
}

/**
 * Get current circuit state (for debugging)
 */
export function getCircuitState(): {
  state: CircuitState
  lastFailure: number
  cooldownRemaining: number
} {
  const cooldownRemaining =
    state === 'open' ? Math.max(0, COOLDOWN_MS - (Date.now() - lastFailure)) : 0

  return { state, lastFailure, cooldownRemaining }
}
