/**
 * OAuth/Supabase Auth error formatting utilities
 *
 * Parses Supabase Auth errors into user-friendly messages and error codes
 * that can be used with URL redirects (e.g., /login?error=oauth_error)
 */

/**
 * OAuth error codes that map to user-friendly displays
 * These codes are used in URL query params and matched by auth-error-display.tsx
 */
export type OAuthErrorCode =
  | 'user_cancelled'
  | 'oauth_error'
  | 'auth_failed'
  | 'database_error'
  | 'rate_limit'
  | 'network_error'
  | 'oauth_config_error'

/**
 * OAuth error result with code and message
 */
export interface OAuthErrorResult {
  code: OAuthErrorCode
  message: string
}

/**
 * Error patterns for categorization
 */
const ERROR_PATTERNS = {
  user_cancelled: [
    'user cancelled',
    'user denied',
    'access_denied',
    'user rejected',
    'consent required',
  ],
  rate_limit: [
    'rate limit',
    'too many requests',
    '429',
    'exceeded',
  ],
  network: [
    'network',
    'fetch',
    'econnrefused',
    'enotfound',
    'timeout',
    'socket',
  ],
  database: [
    'database',
    'saving',
    'constraint',
    'duplicate',
    'unique',
    'insert',
    'update',
  ],
  config: [
    'not enabled',
    'not configured',
    'provider',
    'client_id',
    'client_secret',
    'redirect',
    'invalid_client',
  ],
} as const

/**
 * Parses a Supabase Auth error into a user-friendly error result
 *
 * @param error - Error from Supabase auth operations
 * @returns OAuthErrorResult with code and message
 *
 * @example
 * ```ts
 * const { error } = await supabase.auth.signInWithOAuth(...)
 * if (error) {
 *   const result = parseOAuthError(error)
 *   redirect(`/login?error=${result.code}`)
 * }
 * ```
 */
export function parseOAuthError(error: unknown): OAuthErrorResult {
  const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase()

  // Check for user cancellation
  if (ERROR_PATTERNS.user_cancelled.some(p => message.includes(p))) {
    return {
      code: 'user_cancelled',
      message: 'Sign-in was cancelled. Please try again when ready.',
    }
  }

  // Check for rate limiting
  if (ERROR_PATTERNS.rate_limit.some(p => message.includes(p))) {
    return {
      code: 'rate_limit',
      message: 'Too many sign-in attempts. Please wait a moment and try again.',
    }
  }

  // Check for network errors
  if (ERROR_PATTERNS.network.some(p => message.includes(p))) {
    return {
      code: 'network_error',
      message: 'Unable to connect to authentication service. Please check your connection.',
    }
  }

  // Check for database errors
  if (ERROR_PATTERNS.database.some(p => message.includes(p))) {
    return {
      code: 'database_error',
      message: 'Could not complete account setup. Please contact your administrator.',
    }
  }

  // Check for OAuth configuration errors
  if (ERROR_PATTERNS.config.some(p => message.includes(p))) {
    return {
      code: 'oauth_config_error',
      message: 'OAuth provider is not configured correctly. Please contact the administrator.',
    }
  }

  // Default to generic OAuth error
  return {
    code: 'oauth_error',
    message: 'Sign-in failed. Please try again or use a different sign-in method.',
  }
}

/**
 * Formats an OAuth error for user display (direct message, not code)
 *
 * @param error - Error from OAuth/auth operations
 * @returns User-friendly error message
 */
export function formatOAuthError(error: unknown): string {
  return parseOAuthError(error).message
}

/**
 * Builds a redirect URL with the appropriate error code
 *
 * @param baseUrl - Base URL for redirect (e.g., '/login')
 * @param error - Error to encode
 * @returns URL with error query param
 *
 * @example
 * ```ts
 * const { error } = await supabase.auth.signInWithOAuth(...)
 * if (error) {
 *   redirect(buildOAuthErrorRedirect('/login', error))
 * }
 * ```
 */
export function buildOAuthErrorRedirect(baseUrl: string, error: unknown): string {
  const { code } = parseOAuthError(error)
  const url = new URL(baseUrl, 'http://localhost')
  url.searchParams.set('error', code)
  return `${url.pathname}${url.search}`
}
