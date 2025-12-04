import { Flame, CheckCircle2, TrendingUp } from 'lucide-react'
import { Text } from '@/components/typography'
import { cn } from '@shared/utils'
import { getAcceptanceRateColor } from '@/lib/utils/acceptance-rate'

interface StreakDisplayProps {
  currentStreak: number
  totalReviews: number
  acceptanceRate: number
  variant?: 'compact' | 'full'
  className?: string
}

/**
 * StreakDisplay - Personal stats display
 *
 * Pure presentation component - receives stats as props.
 * Loading states are handled by Suspense in the parent.
 */
export function StreakDisplay({
  currentStreak,
  totalReviews,
  acceptanceRate,
  variant = 'compact',
  className,
}: StreakDisplayProps) {
  if (variant === 'compact') {
    return (
      <div className={cn('flex items-center gap-4', className)}>
        <div className="flex items-center gap-1.5">
          <Flame
            className={cn(
              'h-4 w-4',
              currentStreak > 0 ? 'text-orange-500' : 'text-muted-foreground'
            )}
          />
          <Text variant="strong" as="span" className="tabular-nums">
            {currentStreak}
          </Text>
          <Text variant="muted" as="span">
            day{currentStreak !== 1 ? 's' : ''}
          </Text>
        </div>

        <Text variant="muted" as="span">|</Text>

        <div className="flex items-center gap-1.5">
          <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          <Text variant="strong" as="span" className="tabular-nums">{totalReviews}</Text>
          <Text variant="muted" as="span">reviews</Text>
        </div>

        <Text variant="muted" as="span">|</Text>

        <div className="flex items-center gap-1.5">
          <TrendingUp
            className={cn(
              'h-4 w-4',
              acceptanceRate != null ? getAcceptanceRateColor(acceptanceRate) : 'text-muted-foreground'
            )}
          />
          <Text variant="strong" as="span" className="tabular-nums">
            {acceptanceRate != null ? `${acceptanceRate}%` : '—'}
          </Text>
        </div>
      </div>
    )
  }

  // Full variant - for personal analytics page
  return (
    <div className={cn('space-y-4', className)}>
      {/* Streak highlight */}
      <div className="flex items-center gap-3">
        <div
          className={cn(
            'flex h-12 w-12 items-center justify-center rounded-full',
            currentStreak > 0 ? 'bg-orange-500/10' : 'bg-muted'
          )}
        >
          <Flame
            className={cn(
              'h-6 w-6',
              currentStreak > 0 ? 'text-orange-500' : 'text-muted-foreground'
            )}
          />
        </div>
        <div>
          <div className="text-2xl font-bold tabular-nums">
            {currentStreak}
            <Text variant="muted" as="span" className="text-base font-normal ml-1">
              day streak
            </Text>
          </div>
          {currentStreak > 0 && (
            <Text variant="muted">Keep reviewing to maintain your streak!</Text>
          )}
          {currentStreak === 0 && (
            <Text variant="muted">Start reviewing to build a streak</Text>
          )}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-lg border bg-card p-3">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <CheckCircle2 className="h-4 w-4" />
            <Text variant="help" as="span">Total Reviews</Text>
          </div>
          <div className="text-xl font-semibold tabular-nums">{totalReviews}</div>
        </div>

        <div className="rounded-lg border bg-card p-3">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <TrendingUp className={cn('h-4 w-4', acceptanceRate != null ? getAcceptanceRateColor(acceptanceRate) : 'text-muted-foreground')} />
            <Text variant="help" as="span">Acceptance Rate</Text>
          </div>
          <div
            className={cn(
              'text-xl font-semibold tabular-nums',
              acceptanceRate != null ? getAcceptanceRateColor(acceptanceRate) : 'text-muted-foreground'
            )}
          >
            {acceptanceRate != null ? `${acceptanceRate}%` : '—'}
          </div>
        </div>
      </div>
    </div>
  )
}
