import { Loader2 } from 'lucide-react'
import { Text } from '@/components/typography/text'
import { cn } from '@shared/utils'

interface SavingIndicatorProps {
  /** Whether the save operation is in progress */
  isSaving: boolean
  /** Optional custom message (defaults to "Saving...") */
  message?: string
  /**
   * Position variant:
   * - 'inline': Renders in document flow (default)
   * - 'card': Absolute positioned in top-right of parent (parent needs relative)
   */
  position?: 'inline' | 'card'
}

/**
 * SavingIndicator - Saving state indicator with position variants
 *
 * Shows a spinner and message when an auto-save operation is in progress.
 * Returns null when not saving to avoid layout shifts.
 *
 * Use position="card" for cards with auto-save - positions in top-right corner.
 * Parent element must have `relative` positioning for 'card' variant.
 */
export function SavingIndicator({ isSaving, message = 'Saving...', position = 'inline' }: SavingIndicatorProps) {
  if (!isSaving) return null

  return (
    <div
      className={cn(
        'flex items-center gap-2',
        position === 'card' && 'absolute top-4 right-4'
      )}
    >
      <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
      <Text variant="help" as="span">
        {message}
      </Text>
    </div>
  )
}
