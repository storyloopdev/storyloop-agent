import { cn } from '@shared/utils'

interface StepNumberProps {
  /** The step number to display */
  number: number
  /** Additional CSS classes */
  className?: string
}

/**
 * StepNumber - A numbered badge for indicating ordered steps
 *
 * Used in setup flows and configuration wizards to show step progression.
 * Displays a number in a circular badge with neutral styling.
 */
export function StepNumber({ number, className }: StepNumberProps) {
  return (
    <div
      className={cn(
        'flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium text-muted-foreground',
        className
      )}
    >
      {number}
    </div>
  )
}
