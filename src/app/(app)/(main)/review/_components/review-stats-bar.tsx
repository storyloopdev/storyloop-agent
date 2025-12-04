'use client'

/**
 * ReviewStatsBar - Client Component
 *
 * Displays user's current streak and stats above the review card.
 * Uses SWR for real-time data from the achievements API.
 */

import Link from 'next/link'
import useSWR from 'swr'
import { Flame, CheckCircle2, TrendingUp, ChevronRight } from 'lucide-react'
import { Skeleton } from '@/components/skeleton'
import { cn } from '@shared/utils'
import { getAcceptanceRateColor } from '@/lib/utils/acceptance-rate'

interface UserStats {
  totalReviews: number
  acceptanceRate: number
  currentStreak: number
  longestStreak: number
}

interface AchievementsResponse {
  stats: UserStats
}

const fetcher = async (url: string): Promise<AchievementsResponse> => {
  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to fetch')
  return res.json()
}

export function ReviewStatsBar() {
  const { data, isLoading } = useSWR<AchievementsResponse>(
    '/api/analytics/achievements',
    fetcher,
    {
      refreshInterval: 120000, // Refresh every 2 min
      revalidateOnFocus: false,
      dedupingInterval: 30000,
    }
  )

  const stats = data?.stats

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-4 text-sm">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-5 w-16" />
      </div>
    )
  }

  if (!stats) {
    return null
  }

  return (
    <Link
      href="/analytics/me"
      className="group flex items-center justify-center gap-4 text-sm py-2 px-4 rounded-lg hover:bg-muted/50 transition-colors"
    >
      {/* Streak */}
      <div className="flex items-center gap-1.5">
        <Flame
          className={cn(
            'h-4 w-4',
            stats.currentStreak > 0 ? 'text-orange-500' : 'text-muted-foreground'
          )}
        />
        <span className="font-medium tabular-nums">
          {stats.currentStreak}
        </span>
        <span className="text-muted-foreground">
          day{stats.currentStreak !== 1 ? 's' : ''}
        </span>
      </div>

      <span className="text-muted-foreground/50">|</span>

      {/* Reviews */}
      <div className="flex items-center gap-1.5">
        <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
        <span className="tabular-nums">{stats.totalReviews}</span>
        <span className="text-muted-foreground">reviews</span>
      </div>

      <span className="text-muted-foreground/50">|</span>

      {/* Acceptance rate */}
      <div className="flex items-center gap-1.5">
        <TrendingUp
          className={cn(
            'h-4 w-4',
            getAcceptanceRateColor(stats.acceptanceRate)
          )}
        />
        <span className="tabular-nums">{stats.acceptanceRate}%</span>
      </div>

      {/* Arrow on hover */}
      <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
    </Link>
  )
}
