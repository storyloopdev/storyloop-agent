import { getEnrichedLeaderboard } from '@/lib/db/queries/point-events'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { requireAuth } from '@/lib/auth/guards'
import { Stack } from '@/components/layout'
import { LeaderboardHeader, type Period } from './_components/leaderboard-header'
import { LeaderboardList } from './_components/leaderboard-list'
import { LeaderboardFooter } from './_components/leaderboard-footer'
import { LeaderboardEmptyState } from './_components/empty-state'
import { LeaderboardCard } from './_components/leaderboard-card'

export const metadata = {
  title: 'Leaderboard | Storyloop',
  description: 'Top contributors ranked by review participation',
}

interface LeaderboardPageProps {
  searchParams: Promise<{
    period?: string
  }>
}

export default async function LeaderboardPage({ searchParams }: LeaderboardPageProps) {
  const session = await requireAuth()
  const workspaceId = await getCurrentWorkspaceId()

  if (!workspaceId) {
    throw new Error('No workspace context')
  }

  const params = await searchParams
  const period = (params.period === 'week' || params.period === 'month' || params.period === 'alltime'
    ? params.period
    : 'alltime') as Period

  const { leaders, currentUser } = await getEnrichedLeaderboard(
    workspaceId,
    session.user.id,
    { period, limit: 10 }
  )

  const isCurrentUserInList = currentUser ? currentUser.rank <= 10 : false
  const hasNoContributors = leaders.length === 0

  return (
    <Stack gap={4} align="center" className="min-h-full px-4 py-6">
      <Stack gap={4} className="w-full max-w-xl">
        <LeaderboardHeader currentPeriod={period} />

        <LeaderboardCard>
          {hasNoContributors ? (
            <LeaderboardEmptyState />
          ) : (
            <>
              <LeaderboardList
                entries={leaders}
                currentUserId={session.user.id}
              />

              {currentUser && !isCurrentUserInList && (
                <LeaderboardFooter currentUser={currentUser} />
              )}
            </>
          )}
        </LeaderboardCard>
      </Stack>
    </Stack>
  )
}
