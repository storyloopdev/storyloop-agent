/**
 * Error categorization system for consistent user-friendly error messages
 *
 * This module provides a framework-level solution that:
 * 1. Detects error types (network, auth, rate limit, etc.)
 * 2. Returns user-friendly messages following "What happened → What to do" pattern
 * 3. Passes through already-formatted messages from domain formatters
 */

/**
 * Error categories for classification
 */
export type ErrorCategory =
  | 'network'      // Connection, DNS, timeout errors
  | 'auth'         // Authentication/authorization failures
  | 'validation'   // Input validation errors
  | 'not_found'    // Resource not found
  | 'rate_limit'   // Rate limiting/throttling
  | 'service'      // External service unavailable
  | 'internal'     // Unexpected internal errors

/**
 * Categorized error with user-friendly message
 */
export interface CategorizedError {
  category: ErrorCategory
  message: string
  /** Original error for logging (never exposed to users) */
  originalError?: unknown
}

/**
 * Patterns that indicate an error message has already been formatted
 * by our domain formatters (network.ts, azure-openai.ts, etc.)
 *
 * Formatted messages follow sentence-case with periods and actionable guidance.
 */
const FORMATTED_MESSAGE_PATTERNS = [
  /^.+\. .+\.$/,                    // Two sentences with periods (standard format)
  /^.+ failed\. /i,                 // "X failed. ..."
  /^.+ timed out\. /i,              // "X timed out. ..."
  /^.+ refused\. /i,                // "X refused. ..."
  /^Invalid .+\. /i,                // "Invalid X. ..."
  /^Access denied\. /i,             // "Access denied. ..."
  /^Rate limit exceeded\. /i,       // "Rate limit exceeded. ..."
  /^Deployment ".+" not found\. /i, // Azure OpenAI deployment errors
  /^Resource not found\. /i,        // Not found errors
]

/**
 * Checks if a message appears to be pre-formatted by our domain formatters
 */
function isFormattedMessage(message: string): boolean {
  return FORMATTED_MESSAGE_PATTERNS.some(pattern => pattern.test(message))
}

/**
 * Network error patterns (lowercase for case-insensitive matching)
 */
const NETWORK_ERROR_PATTERNS = [
  'enotfound',
  'getaddrinfo',
  'econnrefused',
  'econnreset',
  'etimedout',
  'socket',
  'fetch failed',
  'network',
  'ssl',
  'certificate',
  'cert',
]

/**
 * Auth error patterns
 */
const AUTH_ERROR_PATTERNS = [
  'unauthorized',
  'unauthenticated',
  'forbidden',
  'invalid token',
  'invalid pat',
  'access denied',
  'permission denied',
  'not authorized',
  'authentication failed',
  'invalid api key',
  'invalid credentials',
]

/**
 * Rate limit patterns
 */
const RATE_LIMIT_PATTERNS = [
  'rate limit',
  'too many requests',
  'throttl',
  '429',
]

/**
 * Service unavailable patterns
 */
const SERVICE_PATTERNS = [
  'service unavailable',
  'temporarily unavailable',
  '503',
  '502',
  '504',
  'bad gateway',
  'gateway timeout',
]

/**
 * Categorizes an error and returns a user-friendly message
 *
 * This function is designed to be used in safe action error handlers.
 * It will:
 * 1. Pass through already-formatted messages from domain formatters
 * 2. Categorize raw errors and return appropriate user-friendly messages
 * 3. Never expose raw technical details to users
 *
 * @param error - The caught error (may not be an Error instance)
 * @returns User-friendly error message
 *
 * @example
 * ```ts
 * export const authAction = createSafeActionClient({
 *   handleServerError(error) {
 *     return categorizeError(error)
 *   },
 * })
 * ```
 */
export function categorizeError(error: unknown): string {
  // Handle non-Error values
  if (!(error instanceof Error)) {
    return 'An unexpected error occurred. Please try again.'
  }

  const message = error.message

  // Pass through already-formatted messages from domain formatters
  if (isFormattedMessage(message)) {
    return message
  }

  const lowerMessage = message.toLowerCase()

  // Check for AbortError (timeout via AbortController)
  if (error.name === 'AbortError') {
    return 'The request timed out. Please check your connection and try again.'
  }

  // Check for network errors
  if (NETWORK_ERROR_PATTERNS.some(pattern => lowerMessage.includes(pattern))) {
    return 'Unable to connect to the service. Please check your network connection and try again.'
  }

  // Check for auth errors
  if (AUTH_ERROR_PATTERNS.some(pattern => lowerMessage.includes(pattern))) {
    // Keep specific auth messages if they're short and user-friendly
    if (message === 'Unauthorized' || message === 'Forbidden - Admin access required') {
      return message
    }
    return 'Authentication failed. Please check your credentials and try again.'
  }

  // Check for rate limiting
  if (RATE_LIMIT_PATTERNS.some(pattern => lowerMessage.includes(pattern))) {
    return 'Too many requests. Please wait a moment and try again.'
  }

  // Check for service unavailability
  if (SERVICE_PATTERNS.some(pattern => lowerMessage.includes(pattern))) {
    return 'The service is temporarily unavailable. Please try again later.'
  }

  // Check for validation-like errors (short, no technical details)
  if (message.length < 100 && !lowerMessage.includes('error') && !lowerMessage.includes('exception')) {
    // Likely a business logic error message - pass through
    return message
  }

  // Default fallback for unrecognized errors
  return 'An unexpected error occurred. Please try again.'
}

/**
 * Creates a categorized error object (useful for logging)
 *
 * @param error - The caught error
 * @returns CategorizedError with category, message, and original error
 */
export function createCategorizedError(error: unknown): CategorizedError {
  const message = categorizeError(error)

  // Determine category based on message patterns
  let category: ErrorCategory = 'internal'

  if (!(error instanceof Error)) {
    return { category: 'internal', message, originalError: error }
  }

  const lowerMessage = error.message.toLowerCase()

  if (error.name === 'AbortError' || NETWORK_ERROR_PATTERNS.some(p => lowerMessage.includes(p))) {
    category = 'network'
  } else if (AUTH_ERROR_PATTERNS.some(p => lowerMessage.includes(p))) {
    category = 'auth'
  } else if (RATE_LIMIT_PATTERNS.some(p => lowerMessage.includes(p))) {
    category = 'rate_limit'
  } else if (SERVICE_PATTERNS.some(p => lowerMessage.includes(p))) {
    category = 'service'
  } else if (lowerMessage.includes('not found') || lowerMessage.includes('404')) {
    category = 'not_found'
  } else if (lowerMessage.includes('invalid') || lowerMessage.includes('required')) {
    category = 'validation'
  }

  return { category, message, originalError: error }
}
