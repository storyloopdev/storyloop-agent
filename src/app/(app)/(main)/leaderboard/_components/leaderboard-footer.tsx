import type { LeaderboardEntry } from '@/lib/db/queries/point-events'
import { LeaderboardRow } from './leaderboard-row'

interface LeaderboardFooterProps {
  currentUser: LeaderboardEntry
}

export function LeaderboardFooter({ currentUser }: LeaderboardFooterProps) {
  return (
    <div className="border-t border-neutral-200">
      <LeaderboardRow
        entry={currentUser}
        isCurrentUser={true}
        showGapToFirst={true}
      />
    </div>
  )
}
