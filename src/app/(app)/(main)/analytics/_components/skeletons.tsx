/**
 * Analytics Skeletons
 *
 * Centralized skeleton components for analytics pages.
 * Uses layout primitives per ARCHITECTURE-RULES.md Rule 3.
 */

import { Skeleton } from '@/components/skeleton'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'
import { Stack, Grid, Inline } from '@/components/layout'

// =============================================================================
// Hero Stats (main workspace analytics)
// =============================================================================

export function HeroStatsSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {/* Hero card skeleton */}
      <div className="lg:col-span-2 rounded-xl border bg-zinc-900/50 p-6 lg:p-8">
        <Skeleton className="h-4 w-32 mb-4 bg-zinc-700" />
        <Skeleton className="h-16 w-40 mb-4 bg-zinc-700" />
        <Skeleton className="h-8 w-48 mb-4 bg-zinc-700" />
        <Skeleton className="h-4 w-56 bg-zinc-700" />
      </div>
      {/* Secondary stats skeleton */}
      <div className="flex flex-col gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex-1 flex items-center gap-4 p-4 rounded-xl border bg-card">
            <Skeleton className="h-10 w-10 rounded-lg" />
            <Stack gap={1}>
              <Skeleton className="h-6 w-16" />
              <Skeleton className="h-4 w-24" />
            </Stack>
          </div>
        ))}
      </div>
    </div>
  )
}

// =============================================================================
// Charts
// =============================================================================

export function ChartSkeleton() {
  return <Skeleton className="h-[200px] w-full" />
}

export function FieldBreakdownSkeleton() {
  return (
    <Stack gap={4}>
      {[...Array(3)].map((_, i) => (
        <Stack key={i} gap={2}>
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-6 w-full" />
        </Stack>
      ))}
    </Stack>
  )
}

// =============================================================================
// Leaderboard
// =============================================================================

export function LeaderboardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Team Leaderboard</CardTitle>
      </CardHeader>
      <CardContent>
        <Stack gap={2}>
          {[...Array(5)].map((_, i) => (
            <LeaderboardRowSkeleton key={i} />
          ))}
        </Stack>
      </CardContent>
    </Card>
  )
}

export function LeaderboardRowSkeleton() {
  return (
    <Inline gap={3} className="px-3 py-2">
      <Skeleton className="h-5 w-8" />
      <Skeleton className="h-7 w-7 rounded-full" />
      <Skeleton className="h-4 w-24" />
      <div className="flex-1" />
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-4 w-12" />
    </Inline>
  )
}

// =============================================================================
// Personal Stats (for /analytics/me)
// =============================================================================

export function StreakSkeleton() {
  return (
    <Stack gap={4}>
      <Inline gap={3}>
        <Skeleton className="h-12 w-12 rounded-full" />
        <Stack gap={1}>
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-48" />
        </Stack>
      </Inline>
      <Grid cols={2} gap={4}>
        <Skeleton className="h-20 rounded-lg" />
        <Skeleton className="h-20 rounded-lg" />
      </Grid>
    </Stack>
  )
}

// =============================================================================
// Achievements
// =============================================================================

export function AchievementsGridSkeleton() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Your Achievements</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(7)].map((_, i) => (
            <AchievementCardSkeleton key={i} />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export function AchievementCardSkeleton() {
  return (
    <div className="rounded-lg border bg-muted/30 p-4">
      <Stack gap={2} align="center">
        <Skeleton className="h-8 w-8 rounded-full" />
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-3 w-16" />
      </Stack>
    </div>
  )
}
