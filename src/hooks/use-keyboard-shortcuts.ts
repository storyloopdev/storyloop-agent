/**
 * useKeyboardShortcuts Hook
 *
 * Generic hook for registering keyboard shortcuts in React components.
 * Handles cleanup and event delegation automatically.
 */

import { useEffect } from 'react'
import { registerKeyBindings } from '@/lib/a11y'

export interface KeyboardShortcut {
  keys: string[]
  handler: (event: KeyboardEvent) => void
  description?: string
}

/**
 * Register keyboard shortcuts with automatic cleanup
 *
 * @param shortcuts - Array of keyboard shortcut definitions
 * @param enabled - Whether shortcuts are currently enabled (default: true)
 *
 * @example
 * ```tsx
 * useKeyboardShortcuts([
 *   {
 *     keys: ['arrowright', 'enter'],
 *     handler: () => handleVoteYes(),
 *     description: 'Vote Yes'
 *   },
 *   {
 *     keys: ['arrowleft', 'escape'],
 *     handler: () => handleVoteNo(),
 *     description: 'Vote No'
 *   }
 * ])
 * ```
 */
export function useKeyboardShortcuts(
  shortcuts: KeyboardShortcut[],
  enabled: boolean = true
): void {
  useEffect(() => {
    if (!enabled || shortcuts.length === 0) {
      return () => {}
    }

    const unregister = registerKeyBindings(
      shortcuts.map(({ keys, handler }) => ({
        keys,
        handler,
      }))
    )

    return unregister
  }, [shortcuts, enabled])
}

/**
 * Specialized hook for review interface keyboard shortcuts
 *
 * @param onVoteYes - Handler for YES vote
 * @param onVoteNo - Handler for NO vote
 * @param enabled - Whether shortcuts are enabled
 *
 * @example
 * ```tsx
 * useReviewKeyboardShortcuts(
 *   () => vote('YES'),
 *   () => vote('NO'),
 *   !!candidate
 * )
 * ```
 */
export function useReviewKeyboardShortcuts(
  onVoteYes: () => void,
  onVoteNo: () => void,
  enabled: boolean = true
): void {
  useKeyboardShortcuts(
    [
      {
        keys: ['arrowright'],
        handler: (event) => {
          event.preventDefault()
          onVoteYes()
        },
        description: 'Vote Yes (Clear)',
      },
      {
        keys: ['arrowleft'],
        handler: (event) => {
          event.preventDefault()
          onVoteNo()
        },
        description: 'Vote No (Needs Revision)',
      },
    ],
    enabled
  )
}
