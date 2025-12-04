import { InfoBox } from '@/components/info-box'
import { Button } from '@/components/button'

interface RetryableErrorProps {
  /** Error message to display */
  message: string
  /** Callback when retry button is clicked */
  onRetry: () => void
  /** Whether a retry is in progress */
  isRetrying?: boolean
  /** Optional className for InfoBox */
  className?: string
}

/**
 * RetryableError - Error message with inline retry action
 *
 * Displays an error InfoBox with a retry button for recoverable errors.
 * Use for auto-save failures where user can retry without data loss.
 */
export function RetryableError({
  message,
  onRetry,
  isRetrying = false,
  className,
}: RetryableErrorProps) {
  return (
    <InfoBox variant="error" showIcon className={className}>
      <div className="flex items-center justify-between gap-4">
        <span>{message}</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={isRetrying}
        >
          {isRetrying ? 'Retrying…' : 'Retry'}
        </Button>
      </div>
    </InfoBox>
  )
}
