import { Suspense } from 'react'
import { getLeaderboard } from '@/lib/db/queries/point-events'
import { getCurrentOrganizationId } from '@/lib/organization/context'
import { requireAuth } from '@/lib/auth/guards'
import LeaderboardClient from './leaderboard-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'

export const metadata = {
  title: 'Leaderboard | adno',
  description: 'Top contributors ranked by clarity review participation',
}

export default async function LeaderboardPage() {
  await requireAuth()
  const organizationId = await getCurrentOrganizationId()

  if (!organizationId) {
    throw new Error('No organization context')
  }

  // Fetch initial all-time leaderboard on server
  const initialLeaders = await getLeaderboard(organizationId, {
    period: 'alltime',
    limit: 100,
  })

  // For now, return placeholder stats since we don't have a getStatistics query yet
  const stats = {
    totalPoints: initialLeaders.reduce((sum, l) => sum + l.totalPoints, 0),
    uniqueUsers: initialLeaders.length,
    eventsByType: {
      CLARITY_VOTE: initialLeaders.reduce((sum, l) => sum + l.eventCount, 0),
    },
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">Leaderboard</h1>
        <p className="text-neutral-600">
          Top contributors ranked by clarity review participation
        </p>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-neutral-600">
              Total Points Awarded
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-neutral-900">{stats.totalPoints}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-neutral-600">
              Active Contributors
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-neutral-900">{stats.uniqueUsers}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-neutral-600">
              Total Reviews
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-neutral-900">
              {stats.eventsByType.CLARITY_VOTE}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Leaderboard Table */}
      <Suspense fallback={<LeaderboardSkeleton />}>
        <LeaderboardClient initialLeaders={initialLeaders} />
      </Suspense>
    </div>
  )
}

function LeaderboardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Loading leaderboard...</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded bg-neutral-100" />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
