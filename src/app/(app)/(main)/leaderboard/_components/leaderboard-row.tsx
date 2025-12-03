import type { LeaderboardEntry } from '@/lib/db/queries/point-events'
import { Avatar } from '@/components/avatar'
import { Text } from '@/components/typography'
import { Inline } from '@/components/layout'
import { cn } from '@/lib/utils'

interface LeaderboardRowProps {
  entry: LeaderboardEntry
  isCurrentUser: boolean
  showGapToFirst?: boolean
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-700">
        1
      </span>
    )
  }
  if (rank === 2) {
    return (
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-200 text-xs font-bold text-neutral-600">
        2
      </span>
    )
  }
  if (rank === 3) {
    return (
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-50 text-xs font-bold text-amber-600">
        3
      </span>
    )
  }
  return (
    <span className="flex h-6 w-6 items-center justify-center text-sm tabular-nums text-neutral-400">
      {rank}
    </span>
  )
}

export function LeaderboardRow({ entry, isCurrentUser, showGapToFirst = false }: LeaderboardRowProps) {
  const isFirst = entry.rank === 1
  const displayName = entry.name || entry.username

  return (
    <Inline
      gap={3}
      className={cn(
        'px-4 py-3',
        isFirst && 'bg-amber-50/50',
        isCurrentUser && !isFirst && 'bg-blue-50/50'
      )}
    >
      {/* Rank */}
      <div className="w-8 flex-shrink-0">
        <RankBadge rank={entry.rank} />
      </div>

      {/* Avatar */}
      <Avatar
        name={entry.name}
        username={entry.username}
        size="sm"
      />

      {/* Name */}
      <div className="min-w-0 flex-1">
        <Text
          as="span"
          variant="strong"
          className={cn(
            'block truncate',
            isFirst && 'font-semibold',
            isCurrentUser && 'text-blue-900'
          )}
        >
          {displayName}
          {isCurrentUser && (
            <Text as="span" variant="help" className="ml-1.5 text-blue-600">
              (you)
            </Text>
          )}
        </Text>
      </div>

      {/* Points */}
      <div className="text-right">
        <span
          className={cn(
            'text-sm font-semibold tabular-nums',
            isFirst ? 'text-amber-700' : 'text-neutral-900'
          )}
        >
          {entry.totalPoints.toLocaleString()}
        </span>
        <Text as="span" variant="help" className="ml-0.5">
          pts
        </Text>
      </div>

      {/* Reviews or Gap to #1 */}
      <div className="w-20 text-right">
        {showGapToFirst && entry.gapToFirst > 0 ? (
          <Text as="span" variant="help" className="text-blue-600">
            {entry.gapToFirst.toLocaleString()} behind #1
          </Text>
        ) : (
          <>
            <span className="text-sm tabular-nums text-neutral-500">
              {entry.eventCount}
            </span>
            <Text as="span" variant="help" className="ml-0.5">
              reviews
            </Text>
          </>
        )}
      </div>
    </Inline>
  )
}
