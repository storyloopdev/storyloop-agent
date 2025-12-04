import { Suspense } from 'react'
import { requireAuth } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { Stack } from '@/components/layout'
import { Heading, Text } from '@/components/typography'
import {
  fetchAnalyticsSummary,
  fetchQualityTrend,
  fetchFieldBreakdown,
  fetchUserEngagementWithNames,
} from '@/lib/api/analytics/server'
import type { DateRange } from '@/lib/api/analytics'
import { HeroStats } from './_components/hero-stats'
import { QualityTrendChart } from './_components/quality-trend-chart'
import { FieldBreakdownChart } from './_components/field-breakdown-chart'
import { Leaderboard } from '@/components/leaderboard'
import { adaptAnalyticsLeaderboard } from '@/components/leaderboard-adapters'
import {
  HeroStatsSkeleton,
  ChartSkeleton,
  FieldBreakdownSkeleton,
  LeaderboardSkeleton,
} from './_components/skeletons'

export const metadata = {
  title: 'Analytics | Storyloop',
  description: 'Review quality metrics and engagement analytics',
}

interface PageProps {
  searchParams: Promise<{ range?: string }>
}

export default async function AnalyticsPage({ searchParams }: PageProps) {
  const session = await requireAuth()
  const workspaceId = await getCurrentWorkspaceId()
  const { range = '30D' } = await searchParams
  const dateRange = range as DateRange

  if (!workspaceId) {
    throw new Error('No workspace context')
  }

  return (
    <Stack gap={6} maxWidth="large">
      {/* Header */}
      <Stack gap={1}>
        <Heading level="page">Workspace</Heading>
        <Text variant="muted">Track review quality and team engagement</Text>
      </Stack>

      {/* Hero Stats Section */}
      <Suspense fallback={<HeroStatsSkeleton />}>
        <HeroStatsLoader workspaceId={workspaceId} dateRange={dateRange} />
      </Suspense>

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-5">
        {/* Trend Chart - Takes more space */}
        <div className="lg:col-span-3">
          <Suspense fallback={<ChartSkeleton />}>
            <QualityTrendLoader
              workspaceId={workspaceId}
              dateRange={dateRange}
            />
          </Suspense>
        </div>

        {/* Field Breakdown - Compact */}
        <div className="lg:col-span-2">
          <Suspense fallback={<FieldBreakdownSkeleton />}>
            <FieldBreakdownLoader
              workspaceId={workspaceId}
              dateRange={dateRange}
            />
          </Suspense>
        </div>
      </div>

      {/* Leaderboard */}
      <Suspense fallback={<LeaderboardSkeleton />}>
        <LeaderboardLoader
          workspaceId={workspaceId}
          dateRange={dateRange}
          currentUserId={session.user.id}
        />
      </Suspense>
    </Stack>
  )
}

// =============================================================================
// Async Server Components for Data Loading
// =============================================================================

async function HeroStatsLoader({
  workspaceId,
  dateRange,
}: {
  workspaceId: string
  dateRange: DateRange
}) {
  try {
    // Fetch both summary and trend data for the hero section
    const [summary, trendData] = await Promise.all([
      fetchAnalyticsSummary(workspaceId, dateRange),
      fetchQualityTrend(workspaceId, dateRange),
    ])

    if (!summary) {
      return <HeroStatsEmpty />
    }

    return <HeroStats summary={summary} trendData={trendData} />
  } catch {
    return <HeroStatsEmpty />
  }
}

function HeroStatsEmpty() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="lg:col-span-2 rounded-xl border border-dashed bg-muted/30 p-8 flex flex-col items-center justify-center text-center">
        <div className="rounded-full bg-muted p-3 mb-3">
          <svg className="h-6 w-6 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        </div>
        <p className="text-sm font-medium text-muted-foreground">No review data yet</p>
        <p className="text-xs text-muted-foreground/70 mt-1">Start reviewing work items to see your analytics</p>
      </div>
      <div className="flex flex-col gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex-1 rounded-xl border border-dashed bg-muted/20 p-4" />
        ))}
      </div>
    </div>
  )
}

async function QualityTrendLoader({
  workspaceId,
  dateRange,
}: {
  workspaceId: string
  dateRange: DateRange
}) {
  try {
    const trend = await fetchQualityTrend(workspaceId, dateRange)
    return <QualityTrendChart data={trend} />
  } catch {
    return <QualityTrendChart data={[]} />
  }
}

async function FieldBreakdownLoader({
  workspaceId,
  dateRange,
}: {
  workspaceId: string
  dateRange: DateRange
}) {
  try {
    const breakdown = await fetchFieldBreakdown(workspaceId, dateRange)
    return <FieldBreakdownChart data={breakdown} />
  } catch {
    return <FieldBreakdownChart data={[]} />
  }
}

async function LeaderboardLoader({
  workspaceId,
  dateRange,
  currentUserId,
}: {
  workspaceId: string
  dateRange: DateRange
  currentUserId: string
}) {
  try {
    const users = await fetchUserEngagementWithNames(workspaceId, dateRange, 10)
    const leaderboardUsers = adaptAnalyticsLeaderboard(users)
    return <Leaderboard users={leaderboardUsers} currentUserId={currentUserId} title="Team Leaderboard" />
  } catch {
    return <Leaderboard users={[]} currentUserId={currentUserId} title="Team Leaderboard" />
  }
}
