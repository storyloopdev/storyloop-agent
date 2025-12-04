/**
 * Analytics Skeletons
 *
 * Centralized skeleton components for analytics pages.
 * Uses layout primitives per ARCHITECTURE-RULES.md Rule 3.
 */

import { Skeleton } from '@/components/skeleton'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'
import { Badge } from '@/components/badge'
import { Stack, Grid, Inline } from '@/components/layout'
import { ChartContainer } from './chart-container'
import { BarChart3, TrendingUp } from 'lucide-react'

// =============================================================================
// Hero Stats (main workspace analytics)
// =============================================================================

export function HeroStatsSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {/* Hero card skeleton - peachy background */}
      <div className="lg:col-span-2 rounded-xl bg-brand shadow-md p-6 lg:p-8">
        <Skeleton className="h-4 w-32 mb-4 bg-zinc-700/20" />
        <Skeleton className="h-16 w-40 mb-4 bg-zinc-700/30" />
        <Skeleton className="h-8 w-48 mb-4 bg-zinc-700/20" />
        <Skeleton className="h-4 w-56 bg-zinc-700/20" />
      </div>
      {/* Secondary stats skeleton */}
      <div className="flex flex-col gap-4">
        {[1, 2].map((i) => (
          <div key={i} className="flex-1 flex items-center gap-4 p-4 rounded-xl border border-zinc-100 bg-brand-muted">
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
  return (
    <ChartContainer
      title="Trend"
      icon={<TrendingUp />}
      accentColor="blue"
      insight="Loading trend analysis..."
    >
      <Skeleton className="h-[180px] w-full" />
    </ChartContainer>
  )
}

export function FieldBreakdownSkeleton() {
  return (
    <ChartContainer title="By Field" icon={<BarChart3 />} accentColor="purple">
      <Stack gap={4}>
        {[...Array(3)].map((_, i) => (
          <Stack key={i} gap={2}>
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-2.5 w-full" />
          </Stack>
        ))}
      </Stack>
    </ChartContainer>
  )
}

// =============================================================================
// Leaderboard
// =============================================================================

export function LeaderboardSkeleton() {
  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b bg-gradient-to-r from-transparent to-muted/20">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold">Team Leaderboard</h3>
        </div>
      </div>

      {/* Rows */}
      <div className="divide-y divide-border/50">
        {[...Array(3)].map((_, i) => (
          <LeaderboardRowSkeleton key={i} />
        ))}
      </div>
    </div>
  )
}

export function LeaderboardRowSkeleton() {
  return (
    <Inline gap={3} className="px-6 py-3.5">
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
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Your Achievements</CardTitle>
          <Badge variant="secondary">
            <Skeleton className="h-4 w-8 bg-muted-foreground/20" />
          </Badge>
        </div>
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
        {/* Extra space for potential progress bar */}
        <div className="w-full mt-1">
          <Skeleton className="h-1.5 w-full" />
        </div>
      </Stack>
    </div>
  )
}
