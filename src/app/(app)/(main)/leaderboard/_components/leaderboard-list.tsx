import type { LeaderboardEntry } from '@/lib/db/queries/point-events'
import { Avatar } from './avatar'
import { cn } from '@/lib/utils'

interface LeaderboardListProps {
  entries: LeaderboardEntry[]
  currentUserId: string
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

export function LeaderboardList({ entries, currentUserId }: LeaderboardListProps) {
  return (
    <div className="divide-y divide-neutral-100">
      {entries.map((entry) => {
        const isCurrentUser = entry.userId === currentUserId
        const isFirst = entry.rank === 1
        const displayName = entry.name || entry.username

        return (
          <div
            key={entry.userId}
            className={cn(
              'flex items-center gap-3 px-4 py-3',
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
              <span
                className={cn(
                  'block truncate text-sm',
                  isFirst ? 'font-semibold text-neutral-900' : 'font-medium text-neutral-700',
                  isCurrentUser && 'text-blue-900'
                )}
              >
                {displayName}
                {isCurrentUser && (
                  <span className="ml-1.5 text-xs font-normal text-blue-600">(you)</span>
                )}
              </span>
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
              <span className="ml-0.5 text-xs text-neutral-400">pts</span>
            </div>

            {/* Reviews */}
            <div className="w-16 text-right">
              <span className="text-sm tabular-nums text-neutral-500">
                {entry.eventCount}
              </span>
              <span className="ml-0.5 text-xs text-neutral-400">reviews</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
