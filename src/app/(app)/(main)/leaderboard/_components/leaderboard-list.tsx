import type { LeaderboardEntry } from '@/lib/db/queries/point-events'
import { LeaderboardRow } from './leaderboard-row'

interface LeaderboardListProps {
  entries: LeaderboardEntry[]
  currentUserId: string
}

export function LeaderboardList({ entries, currentUserId }: LeaderboardListProps) {
  return (
    <div className="divide-y divide-neutral-100">
      {entries.map((entry) => (
        <LeaderboardRow
          key={entry.userId}
          entry={entry}
          isCurrentUser={entry.userId === currentUserId}
        />
      ))}
    </div>
  )
}
