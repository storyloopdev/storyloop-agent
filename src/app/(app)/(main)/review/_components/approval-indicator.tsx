/**
 * ApprovalIndicator Component
 *
 * Displays approval progress for AI-suggested improvements.
 * Uses InfoBox for consistent styling with the design system.
 */

import { CheckCircle2 } from 'lucide-react'
import { InfoBox } from '@/components/info-box'
import { cn } from '@shared/utils'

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
    <InfoBox
      variant="info"
      className={cn('flex items-center justify-center', className)}
      aria-label={`${approvalCount} of ${approvalThreshold} approvals`}
    >
      <div className="flex items-center gap-3">
        {/* Progress checkmarks */}
        <div className="flex gap-1" aria-hidden="true">
          {Array.from({ length: approvalThreshold }).map((_, i) => (
            <CheckCircle2
              key={i}
              className={cn(
                'size-5',
                i < approvalCount ? 'fill-current' : 'opacity-30'
              )}
            />
          ))}
        </div>
        <span className="font-medium">
          {approvalCount}/{approvalThreshold} approvals
        </span>
        {showLabel && (
          <>
            <span className="opacity-50">·</span>
            <span className="text-xs opacity-80">AI-suggested improvement</span>
          </>
        )}
      </div>
    </InfoBox>
  )
}
