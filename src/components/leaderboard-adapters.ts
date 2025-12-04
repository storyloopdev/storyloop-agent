/**
 * Data adapters to transform domain-specific data into unified leaderboard format
 */

import type { LeaderboardUser } from './leaderboard'
import type { EnrichedUserEngagement } from '@/lib/api/analytics/server'
import type { LeaderboardEntry } from '@/lib/db/queries/point-events'
import { getAcceptanceRateColor, ACCEPTANCE_THRESHOLDS } from '@/lib/utils/acceptance-rate'

// =============================================================================
// Analytics Adapter (Quality-based)
// =============================================================================

export function adaptAnalyticsLeaderboard(
  users: EnrichedUserEngagement[]
): LeaderboardUser[] {
  return users.map((user, index) => {
    const badges: string[] = []
    if (user.acceptance_rate != null && user.acceptance_rate >= ACCEPTANCE_THRESHOLDS.good) {
      badges.push('High quality')
    }

    return {
      rank: index + 1,
      userId: user.user_id,
      name: user.name,
      username: user.email.split('@')[0],
      primaryMetric: {
        value: user.acceptance_rate != null ? `${user.acceptance_rate}%` : '—',
        label: 'quality',
        colorClass: user.acceptance_rate != null
          ? getAcceptanceRateColor(user.acceptance_rate)
          : 'text-muted-foreground',
      },
      secondaryMetric: {
        value: user.total_reviews,
        label: 'reviews',
      },
      badges,
    }
  })
}

// =============================================================================
// Points Adapter (Gamification)
// =============================================================================

export function adaptPointsLeaderboard(
  entries: LeaderboardEntry[]
): LeaderboardUser[] {
  return entries.map((entry) => ({
    rank: entry.rank,
    userId: entry.userId,
    name: entry.name || entry.username,
    username: entry.username,
    primaryMetric: {
      value: entry.totalPoints.toLocaleString(),
      label: 'pts',
      colorClass: entry.rank === 1 ? 'text-brand' : 'text-foreground',
    },
    secondaryMetric: {
      value: entry.eventCount,
      label: 'reviews',
    },
  }))
}
