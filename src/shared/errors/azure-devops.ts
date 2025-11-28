/**
 * Azure DevOps error formatting utilities
 *
 * Parses Azure DevOps API responses into user-friendly error messages.
 * ADO returns errors in various formats:
 * - JSON: { "$id": "1", "message": "TF400813: ...", ... }
 * - JSON: { "error": { "message": "..." } }
 * - Plain text or HTML (for auth redirects)
 */

/**
 * Azure DevOps error response format
 */
interface AzureDevOpsErrorResponse {
  $id?: string
  message?: string
  error?: {
    message?: string
    code?: string
  }
  typeKey?: string
  errorCode?: number
}

/**
 * Parses Azure DevOps HTTP error responses into user-friendly messages
 *
 * @param status - HTTP status code from ADO API
 * @param responseText - Raw response body (may be JSON or HTML)
 * @param context - Additional context (e.g., "organization", "project")
 * @returns User-friendly error message
 *
 * @example
 * ```ts
 * const response = await fetch(adoUrl, { ... })
 * if (!response.ok) {
 *   const text = await response.text()
 *   return parseAzureDevOpsError(response.status, text, 'project access')
 * }
 * ```
 */
export function parseAzureDevOpsError(
  status: number,
  responseText: string,
  context?: string
): string {
  const contextPrefix = context ? `${context}: ` : ''

  // Try to parse JSON error response
  let errorData: AzureDevOpsErrorResponse | null = null
  try {
    errorData = JSON.parse(responseText)
  } catch {
    // Not JSON - may be HTML redirect or plain text
  }

  // Extract error message from various ADO response formats
  const adoMessage =
    errorData?.message ||
    errorData?.error?.message ||
    (typeof errorData === 'string' ? errorData : null)

  // Handle specific status codes
  switch (status) {
    case 400:
      if (adoMessage) {
        // Clean up TF error codes for user display
        const cleanMessage = cleanTFErrorMessage(adoMessage)
        return `${contextPrefix}Invalid request. ${cleanMessage}`
      }
      return `${contextPrefix}Invalid request. Please check your configuration.`

    case 401:
      return 'Invalid PAT token. Please verify your Personal Access Token is correct and not expired.'

    case 403:
      if (adoMessage?.toLowerCase().includes('scope')) {
        return 'Insufficient permissions. Your PAT token may be missing required scopes (Work Items Read).'
      }
      return 'Access denied. Your PAT token may lack permissions for this resource.'

    case 404:
      if (context?.toLowerCase().includes('project')) {
        return 'Project not found. Verify the organization and project names are correct.'
      }
      if (context?.toLowerCase().includes('work item')) {
        return 'Work item not found. It may have been deleted or moved.'
      }
      return `${contextPrefix}Resource not found. Check your Azure DevOps configuration.`

    case 429:
      return 'Azure DevOps rate limit exceeded. Please wait a moment and try again.'

    case 500:
    case 502:
    case 503:
    case 504:
      return 'Azure DevOps service is temporarily unavailable. Please try again later.'

    default:
      // Use ADO message if it looks user-friendly
      if (adoMessage && adoMessage.length < 150) {
        const cleanMessage = cleanTFErrorMessage(adoMessage)
        return `${contextPrefix}${cleanMessage}`
      }
      return `${contextPrefix}Request failed. Please check your configuration and try again.`
  }
}

/**
 * Cleans up Azure DevOps TF error codes for user display
 *
 * ADO errors often include codes like "TF400813: The project ... does not exist"
 * This removes the code prefix while keeping the useful message.
 */
function cleanTFErrorMessage(message: string): string {
  // Remove TF error codes (e.g., "TF400813: ")
  const cleaned = message.replace(/^TF\d+:\s*/i, '')

  // Ensure sentence ends with period
  if (cleaned && !cleaned.endsWith('.') && !cleaned.endsWith('!') && !cleaned.endsWith('?')) {
    return cleaned + '.'
  }

  return cleaned
}

/**
 * Formats Azure DevOps authentication errors
 *
 * @param error - Error from ADO auth check
 * @returns User-friendly error message
 */
export function formatAzureDevOpsAuthError(error: unknown): string {
  if (!(error instanceof Error)) {
    return 'Azure DevOps authentication failed. Please check your credentials.'
  }

  const message = error.message.toLowerCase()

  if (message.includes('401') || message.includes('unauthorized')) {
    return 'Invalid PAT token. Please verify your Personal Access Token is correct and not expired.'
  }

  if (message.includes('403') || message.includes('forbidden')) {
    return 'Access denied. Your PAT token may lack the required permissions.'
  }

  if (message.includes('organization') || message.includes('org')) {
    return 'Organization not found. Please verify your Azure DevOps organization name.'
  }

  return 'Azure DevOps authentication failed. Please check your credentials and try again.'
}
