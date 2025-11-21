/**
 * ApprovalIndicator Component
 *
 * Displays approval progress for AI-suggested improvements.
 * Shows visual progress with checkmarks and current count.
 */

import { CheckCircle2 } from 'lucide-react'

export interface ApprovalIndicatorProps {
  /**
   * Current number of approvals
   */
  approvalCount: number

  /**
   * Total approvals needed to reach threshold
   */
  approvalThreshold: number

  /**
   * Whether to show the "AI-suggested improvement" label
   * @default true
   */
  showLabel?: boolean

  /**
   * Custom className for the container
   */
  className?: string
}

/**
 * Displays approval progress indicator for AI suggestions
 *
 * @example
 * ```tsx
 * <ApprovalIndicator
 *   approvalCount={2}
 *   approvalThreshold={3}
 * />
 * ```
 */
export function ApprovalIndicator({
  approvalCount,
  approvalThreshold,
  showLabel = true,
  className = '',
}: ApprovalIndicatorProps) {
  return (
    <div
      className={`flex items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 ${className}`}
      role="status"
      aria-label={`${approvalCount} of ${approvalThreshold} approvals`}
    >
      <div className="flex items-center gap-2">
        <div className="flex gap-1" aria-hidden="true">
          {Array.from({ length: approvalThreshold }).map((_, i) => (
            <CheckCircle2
              key={i}
              className={`h-5 w-5 ${
                i < approvalCount
                  ? 'fill-blue-600 text-blue-600'
                  : 'text-blue-300'
              }`}
            />
          ))}
        </div>
        <span className="text-sm font-medium text-blue-900">
          {approvalCount}/{approvalThreshold} approvals
        </span>
      </div>
      {showLabel && (
        <span className="text-xs text-blue-700">AI-suggested improvement</span>
      )}
    </div>
  )
}
