import type { LeaderboardEntry } from '@/lib/db/queries/point-events'
import { Avatar } from './avatar'

interface LeaderboardFooterProps {
  currentUser: LeaderboardEntry
}

export function LeaderboardFooter({ currentUser }: LeaderboardFooterProps) {
  const displayName = currentUser.name || currentUser.username

  return (
    <div className="flex items-center gap-3 border-t border-neutral-200 bg-blue-50/50 px-4 py-3">
      {/* Rank */}
      <div className="w-8 flex-shrink-0">
        <span className="flex h-6 w-6 items-center justify-center text-sm font-medium tabular-nums text-blue-700">
          {currentUser.rank}
        </span>
      </div>

      {/* Avatar */}
      <Avatar
        name={currentUser.name}
        username={currentUser.username}
        size="sm"
      />

      {/* Name */}
      <div className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-blue-900">
          {displayName}
          <span className="ml-1.5 text-xs font-normal text-blue-600">(you)</span>
        </span>
      </div>

      {/* Points */}
      <div className="text-right">
        <span className="text-sm font-semibold tabular-nums text-blue-900">
          {currentUser.totalPoints.toLocaleString()}
        </span>
        <span className="ml-0.5 text-xs text-blue-400">pts</span>
      </div>

      {/* Gap to #1 */}
      {currentUser.gapToFirst > 0 && (
        <div className="text-right">
          <span className="text-xs text-blue-600">
            {currentUser.gapToFirst.toLocaleString()} behind #1
          </span>
        </div>
      )}
    </div>
  )
}
