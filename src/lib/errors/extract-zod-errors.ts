import type { ValidationErrors } from 'next-safe-action'

/**
 * Extracts Zod validation errors into flat field-to-message mapping
 * @param validationErrors - Nested Zod error structure from next-safe-action
 * @returns Record of field names to error messages
 *
 * @example
 * ```typescript
 * const validationErrors = {
 *   suggestionApiKey: {
 *     _errors: ["API key appears too short"]
 *   },
 *   suggestionEndpoint: {
 *     _errors: ["Invalid URL format"]
 *   }
 * }
 *
 * const errors = extractFieldErrors(validationErrors)
 * // Returns: { suggestionApiKey: "API key appears too short", suggestionEndpoint: "Invalid URL format" }
 * ```
 */
export function extractFieldErrors(
  validationErrors: ValidationErrors<any>
): Record<string, string> {
  const errors: Record<string, string> = {}

  if (!validationErrors) {
    return errors
  }

  for (const [field, errorData] of Object.entries(validationErrors)) {
    if (typeof errorData === 'object' && errorData !== null && '_errors' in errorData) {
      const errorArray = (errorData as any)._errors
      if (Array.isArray(errorArray) && errorArray.length > 0) {
        errors[field] = errorArray[0]  // Take first error message
      }
    }
  }

  return errors
}
