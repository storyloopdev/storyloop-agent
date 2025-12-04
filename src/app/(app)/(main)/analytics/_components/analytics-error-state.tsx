import { RefreshCw } from 'lucide-react'
import { InfoBox } from '@/components/info-box'
import { cn } from '@shared/utils'

interface AnalyticsErrorStateProps {
  /** Error message to display */
  message?: string
  /** Callback when retry is clicked */
  onRetry?: () => void
  /** Whether a retry is in progress */
  isRetrying?: boolean
  /** Additional CSS classes */
  className?: string
}

/**
 * AnalyticsErrorState - Consistent error display for analytics components
 *
 * Uses InfoBox pattern with inline text link for retry.
 * Follows Linear-style reduced visual noise approach.
 */
export function AnalyticsErrorState({
  message = 'Unable to load data',
  onRetry,
  isRetrying = false,
  className,
}: AnalyticsErrorStateProps) {
  return (
    <div className={cn('flex items-center justify-center py-8', className)}>
      <InfoBox variant="muted" showIcon className="max-w-sm">
        <span>{message}.</span>
        {onRetry && (
          <>
            {' '}
            <button
              onClick={onRetry}
              disabled={isRetrying}
              className={cn(
                'inline-flex items-center gap-1 underline underline-offset-2 hover:no-underline',
                'disabled:opacity-50 disabled:cursor-not-allowed'
              )}
            >
              {isRetrying && <RefreshCw className="h-3 w-3 animate-spin" />}
              {isRetrying ? 'Retrying…' : 'Try again'}
            </button>
          </>
        )}
      </InfoBox>
    </div>
  )
}
