import { Lightbulb } from 'lucide-react'
import { Text } from '@/components/typography'
import { cn } from '@shared/utils'

interface GuidanceBoxProps {
  text: string
  className?: string
}

/**
 * GuidanceBox - Callout for actionable guidance
 *
 * Displays coaching tips with a lightbulb icon in a subtle
 * amber-tinted container. Used in quality pattern cards.
 */
export function GuidanceBox({ text, className }: GuidanceBoxProps) {
  return (
    <div
      className={cn(
        'rounded-lg bg-warning-muted border border-warning-border p-3',
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        <Lightbulb className="h-4 w-4 text-warning shrink-0 mt-0.5" />
        <div className="space-y-0.5 min-w-0">
          <Text variant="help" className="font-medium text-warning-foreground">Guidance</Text>
          <Text variant="muted" className="text-warning-foreground/90 leading-relaxed">{text}</Text>
        </div>
      </div>
    </div>
  )
}
