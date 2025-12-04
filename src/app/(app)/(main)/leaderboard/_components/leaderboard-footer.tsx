import type { LeaderboardEntry } from '@/lib/db/queries/point-events'
import { Text } from '@/components/typography'
import { Inline } from '@/components/layout'

interface LeaderboardFooterProps {
  currentUser: LeaderboardEntry
}

export function LeaderboardFooter({ currentUser }: LeaderboardFooterProps) {
  const displayName = currentUser.name || currentUser.username

  return (
    <div className="border-t border-border/50 px-6 py-4 bg-muted/30">
      <Inline gap={3} align="center" justify="between">
        <div>
          <Text variant="strong" className="block">
            Your Position
          </Text>
          <Text variant="muted" className="text-sm">
            Rank #{currentUser.rank} · {displayName}
          </Text>
        </div>
        <div className="text-right">
          <div className="text-sm font-semibold tabular-nums text-foreground">
            {currentUser.totalPoints.toLocaleString()} pts
          </div>
          {currentUser.gapToFirst > 0 && (
            <Text variant="help" className="text-xs text-blue-600 dark:text-blue-400">
              {currentUser.gapToFirst.toLocaleString()} behind #1
            </Text>
          )}
        </div>
      </Inline>
    </div>
  )
}
