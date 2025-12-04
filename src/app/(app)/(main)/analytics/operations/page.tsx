import { Suspense } from 'react'
import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { Stack } from '@/components/layout'
import { Heading, Text } from '@/components/typography'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'
import {
  fetchAIUsageSummary,
  fetchAIUsageTrend,
  fetchActiveUsersTrend,
} from '@/lib/api/analytics/server'
import { calculateAICost } from '@/lib/services/azure-pricing.service'
import type { DateRange } from '@/lib/api/analytics'
import { CostSummaryCards } from './_components/cost-summary-cards'
import { CostTrendChart } from './_components/cost-trend-chart'
import { ActiveUsersChart } from './_components/active-users-chart'
import { CostSummarySkeleton, ChartSkeleton } from './_components/skeletons'

export const metadata = {
  title: 'Operations | Analytics',
  description: 'AI cost tracking and workspace activity',
}

interface PageProps {
  searchParams: Promise<{ range?: string }>
}

export default async function OperationsPage({ searchParams }: PageProps) {
  await requireWorkspaceAdmin()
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
        <Heading level="page">Operations</Heading>
        <Text variant="muted">AI cost tracking and workspace activity</Text>
      </Stack>

      {/* Cost Summary */}
      <Suspense fallback={<CostSummarySkeleton />}>
        <CostSummaryLoader workspaceId={workspaceId} dateRange={dateRange} />
      </Suspense>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="transition-all hover:shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Cost Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <Suspense fallback={<ChartSkeleton />}>
              <CostTrendLoader
                workspaceId={workspaceId}
                dateRange={dateRange}
              />
            </Suspense>
          </CardContent>
        </Card>

        <Card className="transition-all hover:shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Active Users</CardTitle>
          </CardHeader>
          <CardContent>
            <Suspense fallback={<ChartSkeleton />}>
              <ActiveUsersLoader
                workspaceId={workspaceId}
                dateRange={dateRange}
              />
            </Suspense>
          </CardContent>
        </Card>
      </div>
    </Stack>
  )
}

// =============================================================================
// Async Server Components for Data Loading
// =============================================================================

async function CostSummaryLoader({
  workspaceId,
  dateRange,
}: {
  workspaceId: string
  dateRange: DateRange
}) {
  try {
    const [summary, trend] = await Promise.all([
      fetchAIUsageSummary(workspaceId, dateRange),
      fetchAIUsageTrend(workspaceId, dateRange),
    ])

    // Calculate estimated cost from trend data
    let estimatedCost = 0
    for (const day of trend) {
      const dayCost = await calculateAICost(
        'gpt-4o',
        day.prompt_tokens,
        day.completion_tokens
      )
      estimatedCost += dayCost
    }

    return (
      <CostSummaryCards
        summary={summary}
        estimatedCost={Math.round(estimatedCost * 100) / 100}
      />
    )
  } catch {
    return <CostSummaryCards summary={null} estimatedCost={0} />
  }
}

async function CostTrendLoader({
  workspaceId,
  dateRange,
}: {
  workspaceId: string
  dateRange: DateRange
}) {
  try {
    const trend = await fetchAIUsageTrend(workspaceId, dateRange)

    // Calculate cost for each day
    const costTrend = await Promise.all(
      trend.map(async (day) => {
        const cost = await calculateAICost(
          'gpt-4o',
          day.prompt_tokens,
          day.completion_tokens
        )
        return {
          date: day.date,
          cost,
          requests: day.requests,
          tokens: day.total_tokens,
        }
      })
    )

    return <CostTrendChart data={costTrend} />
  } catch {
    return <CostTrendChart data={[]} />
  }
}

async function ActiveUsersLoader({
  workspaceId,
  dateRange,
}: {
  workspaceId: string
  dateRange: DateRange
}) {
  try {
    const trend = await fetchActiveUsersTrend(workspaceId, dateRange)
    return (
      <ActiveUsersChart
        data={trend.map((d) => ({
          date: d.date,
          uniqueUsers: d.unique_users,
          totalReviews: d.total_reviews,
        }))}
      />
    )
  } catch {
    return <ActiveUsersChart data={[]} />
  }
}
