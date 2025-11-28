/**
 * Shared network error formatting utilities
 *
 * Transforms raw fetch/network errors into user-friendly messages.
 * Used across health checks and connection tests for consistent error UX.
 */

/**
 * Transforms raw fetch/network errors into user-friendly messages
 *
 * @param error - The caught error (may not be an Error instance)
 * @param context - Human-readable context for the error (e.g., "Azure OpenAI connection")
 * @returns User-friendly error message
 *
 * @example
 * ```ts
 * try {
 *   await fetch(url)
 * } catch (error) {
 *   return formatNetworkError(error, 'Azure OpenAI connection')
 *   // Returns: "Azure OpenAI connection failed. Check your network connection and the service URL."
 * }
 * ```
 */
export function formatNetworkError(error: unknown, context: string): string {
  if (!(error instanceof Error)) {
    return `${context} failed. Please try again.`
  }

  const message = error.message.toLowerCase()

  // Timeout (AbortController signal)
  if (error.name === 'AbortError') {
    return `${context} timed out. The service may be unreachable or responding slowly.`
  }

  // DNS resolution failure
  if (message.includes('enotfound') || message.includes('getaddrinfo')) {
    return `${context} failed. Unable to resolve the service address. Check the URL is correct.`
  }

  // Connection refused
  if (message.includes('econnrefused')) {
    return `${context} refused. The service may be down or the URL incorrect.`
  }

  // Connection reset
  if (message.includes('econnreset')) {
    return `${context} was interrupted. The service may have closed the connection unexpectedly.`
  }

  // Generic fetch failure (includes "fetch failed", "network error", etc.)
  if (message.includes('fetch') || message.includes('network')) {
    return `${context} failed. Check your network connection and the service URL.`
  }

  // SSL/TLS errors
  if (
    message.includes('ssl') ||
    message.includes('certificate') ||
    message.includes('cert')
  ) {
    return `${context} failed due to a security certificate issue. Verify the endpoint URL uses a valid certificate.`
  }

  // Socket timeout
  if (message.includes('etimedout') || message.includes('socket')) {
    return `${context} timed out. The service may be slow or unreachable.`
  }

  // Fallback - use original message if it looks user-friendly, otherwise generic
  if (error.message.length > 0 && error.message.length < 100 && !message.includes('error')) {
    return `${context} failed: ${error.message}`
  }

  return `${context} failed. Please check your configuration and try again.`
}
