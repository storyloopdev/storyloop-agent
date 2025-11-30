import { Suspense } from 'react'
import { getLeaderboard } from '@/lib/db/queries/point-events'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { requireAuth } from '@/lib/auth/guards'
import LeaderboardTable from './leaderboard-table'
import PeriodSelector, { type Period } from './period-selector'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'
import { PageHeader } from '@/components/page-header'
import { Stack, Grid, Inline } from '@/components/layout'
import { Heading, Text } from '@/components/typography'
import { LeaderboardSkeleton } from './_components/leaderboard-skeleton'

export const metadata = {
  title: 'Leaderboard | Storyloop',
  description: 'Top contributors ranked by review participation',
}

interface LeaderboardPageProps {
  searchParams: {
    period?: string
  }
}

export default async function LeaderboardPage({ searchParams }: LeaderboardPageProps) {
  await requireAuth()
  const workspaceId = await getCurrentWorkspaceId()

  if (!workspaceId) {
    throw new Error('No workspace context')
  }

  // Parse and validate period from URL
  const period = (searchParams.period === 'week' || searchParams.period === 'month' || searchParams.period === 'alltime'
    ? searchParams.period
    : 'alltime') as Period

  // Fetch leaderboard based on period
  const leaders = await getLeaderboard(workspaceId, {
    period,
    limit: 100,
  })

  // Calculate stats from leaders
  const stats = {
    totalPoints: leaders.reduce((sum, l) => sum + l.totalPoints, 0),
    uniqueUsers: leaders.length,
    eventsByType: {
      SUGGESTION_VOTE: leaders.reduce((sum, l) => sum + l.eventCount, 0),
    },
  }

  return (
    <Stack gap={6}>
      <PageHeader
        level="page"
        title="Leaderboard"
        description="Top contributors ranked by review participation"
      />

      <Grid cols={3} gap={4}>
        <StatCard label="Total Points Awarded" value={stats.totalPoints} />
        <StatCard label="Active Contributors" value={stats.uniqueUsers} />
        <StatCard label="Total Reviews" value={stats.eventsByType.SUGGESTION_VOTE} />
      </Grid>

      <Card>
        <CardHeader>
          <Inline justify="between">
            <CardTitle>Rankings</CardTitle>
            <PeriodSelector currentPeriod={period} />
          </Inline>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<LeaderboardSkeleton />}>
            <LeaderboardTable leaders={leaders} />
          </Suspense>
        </CardContent>
      </Card>
    </Stack>
  )
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <Text variant="muted">{label}</Text>
      </CardHeader>
      <CardContent>
        <Heading level="page">{value}</Heading>
      </CardContent>
    </Card>
  )
}
