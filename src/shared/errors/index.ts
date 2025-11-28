/**
 * Shared error formatting utilities
 *
 * Provides consistent, user-friendly error messages across the application.
 *
 * Architecture:
 * - types.ts: Framework-level error categorization (used in safe action handlers)
 * - network.ts: Network/connection error formatting
 * - http.ts: Generic HTTP status code formatting
 * - azure-openai.ts: Azure OpenAI HTTP error parsing
 * - azure-devops.ts: Azure DevOps HTTP error parsing
 * - oauth.ts: OAuth/Supabase Auth error handling
 */

// Framework-level error handling
export { categorizeError, createCategorizedError } from './types'
export type { ErrorCategory, CategorizedError } from './types'

// Generic error formatters
export { formatNetworkError } from './network'
export {
  formatHttpError,
  getHttpErrorCategory,
  isRateLimitError,
  isServiceUnavailable,
  isAuthError,
} from './http'
export type { HttpErrorCategory } from './http'

// Domain-specific error formatters
export { parseAzureOpenAIError } from './azure-openai'
export {
  parseAzureDevOpsError,
  formatAzureDevOpsAuthError,
} from './azure-devops'
export {
  parseOAuthError,
  formatOAuthError,
  buildOAuthErrorRedirect,
} from './oauth'
export type { OAuthErrorCode, OAuthErrorResult } from './oauth'
