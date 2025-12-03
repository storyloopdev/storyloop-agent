import Link from 'next/link'
import { cn } from '@/lib/utils'
import { Heading } from '@/components/typography'
import { Inline } from '@/components/layout'

export type Period = 'week' | 'month' | 'alltime'

const PERIODS: { key: Period; label: string }[] = [
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
  { key: 'alltime', label: 'All Time' },
]

interface LeaderboardHeaderProps {
  currentPeriod: Period
}

export function LeaderboardHeader({ currentPeriod }: LeaderboardHeaderProps) {
  return (
    <Inline justify="between" className="border-b border-neutral-200 pb-3">
      <Heading level="card">Leaderboard</Heading>

      <Inline gap={1}>
        {PERIODS.map(({ key, label }) => {
          const isActive = currentPeriod === key
          return (
            <Link
              key={key}
              href={`/leaderboard?period=${key}`}
              className={cn(
                'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-neutral-900 text-white'
                  : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
              )}
            >
              {label}
            </Link>
          )
        })}
      </Inline>
    </Inline>
  )
}
