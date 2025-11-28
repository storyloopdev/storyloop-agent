/**
 * Generic HTTP error formatting utilities
 *
 * Provides consistent, user-friendly messages for HTTP status codes.
 * Use domain-specific formatters (azure-devops.ts, azure-openai.ts) when
 * more context is available about the service being called.
 */

/**
 * HTTP error that preserves status code for classification
 *
 * Use this when making HTTP requests so error handlers can determine
 * if errors are permanent (401/403/404) or transient (429/5xx).
 *
 * @example
 * ```ts
 * const response = await fetch(url)
 * if (!response.ok) {
 *   throw new HttpError(response.status, 'Failed to fetch data', response.headers)
 * }
 * ```
 */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly headers?: Headers,
  ) {
    super(message)
    this.name = 'HttpError'
  }

  /**
   * Creates an HttpError from a failed fetch response
   */
  static async fromResponse(response: Response, context?: string): Promise<HttpError> {
    const message = context
      ? `${context}: ${response.statusText}`
      : response.statusText || `HTTP ${response.status}`
    return new HttpError(response.status, message, response.headers)
  }
}

/**
 * Type guard to check if an error is an HttpError
 */
export function isHttpError(error: unknown): error is HttpError {
  return error instanceof HttpError
}

/**
 * Extracts HTTP status from various error types
 * Returns undefined if status cannot be determined
 */
export function getHttpStatus(error: unknown): number | undefined {
  if (error instanceof HttpError) {
    return error.status
  }
  // Handle errors with status property (e.g., from some fetch wrappers)
  if (error && typeof error === 'object' && 'status' in error) {
    const status = (error as { status: unknown }).status
    if (typeof status === 'number') {
      return status
    }
  }
  return undefined
}

/**
 * HTTP status code categories
 */
export type HttpErrorCategory =
  | 'client_error'   // 4xx errors
  | 'server_error'   // 5xx errors
  | 'network_error'  // Connection failures
  | 'unknown'        // Other errors

/**
 * Formats an HTTP status code into a user-friendly message
 *
 * @param status - HTTP status code
 * @param context - Optional context for the error (e.g., "saving changes")
 * @returns User-friendly error message
 *
 * @example
 * ```ts
 * const response = await fetch(url)
 * if (!response.ok) {
 *   return formatHttpError(response.status, 'loading data')
 *   // Returns: "Unable to load data. Please try again."
 * }
 * ```
 */
export function formatHttpError(status: number, context?: string): string {
  const action = context ? context : 'complete the request'

  switch (status) {
    // Client errors
    case 400:
      return `Invalid request. Please check your input and try again.`

    case 401:
      return `Authentication required. Please sign in and try again.`

    case 403:
      return `Access denied. You don't have permission to ${action}.`

    case 404:
      return `The requested resource was not found.`

    case 408:
      return `The request timed out. Please try again.`

    case 409:
      return `A conflict occurred. The data may have been modified by another user.`

    case 413:
      return `The request is too large. Please reduce the size and try again.`

    case 422:
      return `Invalid data. Please check your input and try again.`

    case 429:
      return `Too many requests. Please wait a moment and try again.`

    // Server errors
    case 500:
      return `An internal server error occurred. Please try again later.`

    case 502:
      return `The server received an invalid response. Please try again later.`

    case 503:
      return `The service is temporarily unavailable. Please try again later.`

    case 504:
      return `The server took too long to respond. Please try again later.`

    default:
      if (status >= 400 && status < 500) {
        return `Unable to ${action}. Please check your input and try again.`
      }
      if (status >= 500) {
        return `The server encountered an error. Please try again later.`
      }
      return `An unexpected error occurred. Please try again.`
  }
}

/**
 * Determines the error category from an HTTP status code
 *
 * @param status - HTTP status code
 * @returns Error category
 */
export function getHttpErrorCategory(status: number): HttpErrorCategory {
  if (status >= 400 && status < 500) {
    return 'client_error'
  }
  if (status >= 500) {
    return 'server_error'
  }
  return 'unknown'
}

/**
 * Checks if an HTTP response is a rate limit error
 *
 * @param status - HTTP status code
 * @param headers - Optional response headers to check for retry-after
 * @returns True if rate limited
 */
export function isRateLimitError(status: number): boolean {
  return status === 429
}

/**
 * Checks if an HTTP response indicates the service is unavailable
 *
 * @param status - HTTP status code
 * @returns True if service unavailable
 */
export function isServiceUnavailable(status: number): boolean {
  return status === 502 || status === 503 || status === 504
}

/**
 * Checks if an HTTP response is an authentication error
 *
 * @param status - HTTP status code
 * @returns True if authentication required
 */
export function isAuthError(status: number): boolean {
  return status === 401 || status === 403
}
