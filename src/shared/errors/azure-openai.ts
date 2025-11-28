/**
 * Azure OpenAI error parsing utilities
 *
 * Transforms Azure OpenAI API error responses into user-friendly messages.
 * Used across health checks and connection tests for consistent error UX.
 */

/**
 * Azure OpenAI error response structure
 */
interface AzureOpenAIErrorResponse {
  error?: {
    code?: string
    message?: string
    type?: string
    param?: string
    innererror?: {
      code?: string
      message?: string
    }
  }
}

/**
 * Parses Azure OpenAI error response and returns user-friendly message
 *
 * @param status - HTTP status code from the response
 * @param responseText - Raw response body text (may be JSON or HTML)
 * @param deployment - The deployment name being accessed (for error context)
 * @returns User-friendly error message
 *
 * @example
 * ```ts
 * if (!response.ok) {
 *   const responseText = await response.text().catch(() => '')
 *   return parseAzureOpenAIError(response.status, responseText, 'gpt-4')
 *   // Returns: "Invalid API key. Please check your Azure OpenAI API key and try again."
 * }
 * ```
 */
export function parseAzureOpenAIError(
  status: number,
  responseText: string,
  deployment: string
): string {
  // Try to parse JSON error response
  let errorData: AzureOpenAIErrorResponse | null = null
  try {
    errorData = JSON.parse(responseText)
  } catch {
    // Not JSON, use status-based messages
  }

  const errorCode = errorData?.error?.code?.toLowerCase() || ''
  const innerCode = errorData?.error?.innererror?.code?.toLowerCase() || ''

  // Map status codes and error codes to user-friendly messages
  switch (status) {
    case 401:
      return 'Invalid API key. Please check your Azure OpenAI API key and try again.'
    case 403:
      return 'Access denied. Your API key may lack permissions for this resource or deployment.'
    case 404:
      if (
        errorCode.includes('deploymentnotfound') ||
        innerCode.includes('deploymentnotfound')
      ) {
        return `Deployment "${deployment}" not found. Verify the deployment name matches your Azure OpenAI resource.`
      }
      if (
        errorCode.includes('resourcenotfound') ||
        innerCode.includes('resourcenotfound')
      ) {
        return 'Azure OpenAI resource not found. Check your endpoint URL is correct.'
      }
      return `Resource not found. Check your endpoint URL and deployment name "${deployment}".`
    case 429:
      return 'Rate limit exceeded. Please wait a moment and try again.'
    case 500:
    case 502:
    case 503:
    case 504:
      return 'Azure OpenAI service is temporarily unavailable. Please try again later.'
    default:
      // Include error message from response if available
      if (errorData?.error?.message) {
        return `Azure OpenAI error: ${errorData.error.message}`
      }
      return `Azure OpenAI request failed with status ${status}. Please check your configuration.`
  }
}
