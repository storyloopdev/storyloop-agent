/**
 * Error classification for resilience patterns
 *
 * Classifies errors as permanent or transient to determine retry behavior:
 * - Permanent: won't fix themselves (auth, permission, not found) → disable worker
 * - Transient: may recover (rate limit, server errors, network) → circuit breaker
 *
 * Based on Polly's transient error handling patterns:
 * @see https://github.com/App-vNext/Polly
 */

/**
 * Error classification determining retry behavior
 */
export type ErrorClassification = 'permanent' | 'transient'

/**
 * Classified error with metadata for handling
 */
export interface ClassifiedError {
  /** Whether error may recover (transient) or won't (permanent) */
  classification: ErrorClassification
  /** HTTP status code or error code */
  code: string
  /** User-friendly error message */
  message: string
  /** Whether the operation should be retried */
  retryable: boolean
  /** Suggested retry delay from Retry-After header (ms) */
  retryAfterMs?: number
}

/**
 * Classifies an HTTP status code for resilience handling
 *
 * @param status - HTTP status code
 * @param headers - Optional response headers (for Retry-After)
 * @returns Classified error with retry guidance
 *
 * @example
 * ```ts
 * const classified = classifyHttpError(401)
 * // { classification: 'permanent', code: '401', message: 'Credentials expired or invalid', retryable: false }
 *
 * const classified = classifyHttpError(503)
 * // { classification: 'transient', code: '503', message: 'Service temporarily unavailable', retryable: true }
 * ```
 */
export function classifyHttpError(
  status: number,
  headers?: Headers | Record<string, string>
): ClassifiedError {
  // Permanent errors - configuration issues that won't fix themselves
  if (status === 401) {
    return {
      classification: 'permanent',
      code: '401',
      message: 'Credentials expired or invalid',
      retryable: false,
    }
  }

  if (status === 403) {
    return {
      classification: 'permanent',
      code: '403',
      message: 'Insufficient permissions',
      retryable: false,
    }
  }

  if (status === 404) {
    return {
      classification: 'permanent',
      code: '404',
      message: 'Resource not found',
      retryable: false,
    }
  }

  // Rate limiting - transient but should respect Retry-After
  if (status === 429) {
    const retryAfterMs = parseRetryAfterHeader(headers)
    return {
      classification: 'transient',
      code: '429',
      message: 'Rate limited',
      retryable: true,
      retryAfterMs,
    }
  }

  // Server errors - transient, may recover
  if (status >= 500) {
    return {
      classification: 'transient',
      code: String(status),
      message: status === 503 ? 'Service temporarily unavailable' : 'Server error',
      retryable: true,
    }
  }

  // Other 4xx errors - treat as permanent (bad request, validation, etc.)
  if (status >= 400 && status < 500) {
    return {
      classification: 'permanent',
      code: String(status),
      message: 'Request failed',
      retryable: false,
    }
  }

  // Unknown - default to permanent to be safe
  return {
    classification: 'permanent',
    code: String(status),
    message: 'Unknown error',
    retryable: false,
  }
}

/**
 * Classifies a network/connection error for resilience handling
 *
 * @param error - The caught error
 * @returns Classified error (all network errors are transient)
 *
 * @example
 * ```ts
 * try {
 *   await fetch(url)
 * } catch (error) {
 *   const classified = classifyNetworkError(error)
 *   // { classification: 'transient', code: 'ETIMEDOUT', message: 'Connection timed out', retryable: true }
 * }
 * ```
 */
export function classifyNetworkError(error: Error): ClassifiedError {
  const message = error.message.toLowerCase()
  const name = error.name

  // AbortError from AbortController timeout
  if (name === 'AbortError') {
    return {
      classification: 'transient',
      code: 'TIMEOUT',
      message: 'Request timed out',
      retryable: true,
    }
  }

  // Connection timeout
  if (message.includes('etimedout') || message.includes('timeout')) {
    return {
      classification: 'transient',
      code: 'ETIMEDOUT',
      message: 'Connection timed out',
      retryable: true,
    }
  }

  // Connection reset
  if (message.includes('econnreset')) {
    return {
      classification: 'transient',
      code: 'ECONNRESET',
      message: 'Connection was reset',
      retryable: true,
    }
  }

  // Connection refused
  if (message.includes('econnrefused')) {
    return {
      classification: 'transient',
      code: 'ECONNREFUSED',
      message: 'Connection refused',
      retryable: true,
    }
  }

  // DNS failure
  if (message.includes('enotfound') || message.includes('getaddrinfo')) {
    return {
      classification: 'transient',
      code: 'ENOTFOUND',
      message: 'Unable to resolve host',
      retryable: true,
    }
  }

  // Generic network error
  if (message.includes('network') || message.includes('fetch failed')) {
    return {
      classification: 'transient',
      code: 'NETWORK',
      message: 'Network error',
      retryable: true,
    }
  }

  // SSL/TLS errors - could be config issue, treat as permanent
  if (message.includes('ssl') || message.includes('certificate') || message.includes('cert')) {
    return {
      classification: 'permanent',
      code: 'SSL',
      message: 'SSL/TLS certificate error',
      retryable: false,
    }
  }

  // Unknown network error - default to transient
  return {
    classification: 'transient',
    code: 'UNKNOWN',
    message: error.message || 'Unknown network error',
    retryable: true,
  }
}

/**
 * Classifies any error for resilience handling
 *
 * Attempts to determine if error came from HTTP response or network issue.
 *
 * @param error - The caught error (may not be an Error instance)
 * @param httpStatus - Optional HTTP status if known
 * @param headers - Optional HTTP headers if available
 * @returns Classified error
 */
export function classifyError(
  error: unknown,
  httpStatus?: number,
  headers?: Headers | Record<string, string>
): ClassifiedError {
  // If we have an HTTP status, classify based on that
  if (httpStatus !== undefined) {
    return classifyHttpError(httpStatus, headers)
  }

  // Handle Error instances
  if (error instanceof Error) {
    return classifyNetworkError(error)
  }

  // Non-Error values - default to permanent
  return {
    classification: 'permanent',
    code: 'UNKNOWN',
    message: String(error) || 'Unknown error',
    retryable: false,
  }
}

/**
 * Checks if an error classification indicates a permanent error
 */
export function isPermanentError(classified: ClassifiedError): boolean {
  return classified.classification === 'permanent'
}

/**
 * Checks if an error classification indicates a transient error
 */
export function isTransientError(classified: ClassifiedError): boolean {
  return classified.classification === 'transient'
}

/**
 * Parses Retry-After header value to milliseconds
 *
 * Supports both:
 * - Seconds: "120" → 120000ms
 * - HTTP date: "Wed, 21 Oct 2015 07:28:00 GMT" → calculated delay
 *
 * @param headers - Response headers
 * @returns Delay in milliseconds, or undefined if not present/invalid
 */
function parseRetryAfterHeader(
  headers?: Headers | Record<string, string>
): number | undefined {
  if (!headers) return undefined

  const value =
    headers instanceof Headers
      ? headers.get('retry-after')
      : headers['retry-after'] || headers['Retry-After']

  if (!value) return undefined

  // Try parsing as seconds (most common)
  const seconds = parseInt(value, 10)
  if (!isNaN(seconds)) {
    return seconds * 1000
  }

  // Try parsing as HTTP date
  const date = new Date(value)
  if (!isNaN(date.getTime())) {
    const delay = date.getTime() - Date.now()
    return delay > 0 ? delay : undefined
  }

  return undefined
}
