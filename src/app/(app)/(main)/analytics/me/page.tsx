import { Suspense } from 'react'
import { requireAuth } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { Stack } from '@/components/layout'
import { Heading, Text } from '@/components/typography'
import { fetchAchievements } from '@/lib/api/analytics/server'
import { StreakDisplay } from '../_components/streak-display'
import { AchievementsGridContent } from '../_components/achievements-grid'
import { StreakSkeleton, AchievementsGridSkeleton } from '../_components/skeletons'

export const metadata = {
  title: 'My Stats | Storyloop',
  description: 'View your personal review statistics and achievements',
}

export default async function PersonalAnalyticsPage() {
  const session = await requireAuth()
  const workspaceId = await getCurrentWorkspaceId()

  if (!workspaceId) {
    throw new Error('No workspace context')
  }

  return (
    <Stack gap={6} maxWidth="large">
      {/* Header */}
      <Stack gap={1}>
        <Heading level="page">My Stats</Heading>
        <Text variant="muted">Your personal review statistics and achievements</Text>
      </Stack>

      {/* Content with Suspense */}
      <Suspense fallback={<PersonalStatsCombinedSkeleton />}>
        <PersonalStatsContent
          workspaceId={workspaceId}
          userId={session.user.id}
        />
      </Suspense>
    </Stack>
  )
}

async function PersonalStatsContent({
  workspaceId,
  userId,
}: {
  workspaceId: string
  userId: string
}) {
  const { stats, achievements } = await fetchAchievements(workspaceId, userId)

  return (
    <>
      {/* Streak and Stats */}
      <StreakDisplay
        currentStreak={stats.currentStreak}
        totalReviews={stats.totalReviews}
        acceptanceRate={stats.acceptanceRate}
        variant="full"
      />

      {/* Achievements Grid */}
      <AchievementsGridContent achievements={achievements} />
    </>
  )
}

function PersonalStatsCombinedSkeleton() {
  return (
    <>
      <StreakSkeleton />
      <AchievementsGridSkeleton />
    </>
  )
}
