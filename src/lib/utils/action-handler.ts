/**
 * Action result handler utility for next-safe-action
 * Provides consistent error handling and notification patterns
 */

import { notify } from '@/components/shared/notification'
import type { NotificationMode } from '@/components/shared/notification'

/**
 * Type representing a next-safe-action result
 */
export type ActionResult<T> = {
  data?: T
  serverError?: string
  validationErrors?: Record<string, string[]>
} | null | undefined

/**
 * Options for handling action results
 */
interface HandleActionResultOptions<T> {
  /**
   * Callback executed on successful action
   */
  onSuccess: (data: T) => void
  /**
   * Optional callback for custom error handling
   * If not provided, uses default notification behavior
   */
  onError?: (error: string) => void
  /**
   * Notification mode: 'inline' for form errors, 'toast' for action feedback
   * @default 'toast'
   */
  notificationMode?: NotificationMode
  /**
   * Custom error message for unexpected failures
   * @default 'An error occurred. Please try again.'
   */
  errorMessage?: string
  /**
   * Custom success message (if not provided, no success notification is shown)
   */
  successMessage?: string
}

/**
 * Handle action result from next-safe-action with consistent error handling
 * 
 * @param result - The action result from next-safe-action
 * @param options - Configuration options
 * @returns true if successful, false otherwise
 * 
 * @example
 * ```tsx
 * const result = await inviteUser({ email, role })
 * handleActionResult(result, {
 *   onSuccess: (data) => {
 *     // Handle success
 *     setInvitations(prev => [data.invitation, ...prev])
 *   },
 *   notificationMode: 'toast',
 *   successMessage: 'Invitation sent successfully'
 * })
 * ```
 */
export function handleActionResult<T>(
  result: ActionResult<T>,
  options: HandleActionResultOptions<T>
): boolean {
  const {
    onSuccess,
    onError,
    notificationMode = 'toast',
    errorMessage = 'An error occurred. Please try again.',
    successMessage,
  } = options

  // No result at all
  if (!result) {
    const message = errorMessage
    if (onError) {
      onError(message)
    } else {
      notify.error(message, notificationMode)
    }
    return false
  }

  // Server error
  if (result.serverError) {
    const message = result.serverError
    if (onError) {
      onError(message)
    } else {
      notify.error(message, notificationMode)
    }
    return false
  }

  // Validation errors
  if (result.validationErrors) {
    const errors = Object.values(result.validationErrors).flat()
    const message = errors.length > 0 
      ? errors.join(', ') 
      : errorMessage
    if (onError) {
      onError(message)
    } else {
      notify.error(message, notificationMode)
    }
    return false
  }

  // Success
  if (result.data) {
    onSuccess(result.data)
    if (successMessage) {
      notify.success(successMessage, notificationMode)
    }
    return true
  }

  // Unexpected: no error but no data either
  const message = errorMessage
  if (onError) {
    onError(message)
  } else {
    notify.error(message, notificationMode)
  }
  return false
}

