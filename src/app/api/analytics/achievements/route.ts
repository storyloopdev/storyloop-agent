/**
 * Achievements API Route
 *
 * Returns user achievements with progress towards locked achievements.
 * Uses Supabase (not Tinybird) for achievement data.
 */

import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import {
  getUserAchievements,
  getUserReviewStats,
  getUserStreak,
  ACHIEVEMENT_THRESHOLDS,
  type AchievementType,
} from '@/lib/db/queries/analytics'

export interface AchievementProgress {
  type: string
  name: string
  description: string
  earned: boolean
  earnedAt?: string
  progress?: {
    current: number
    target: number
    percentage: number
  }
}

export async function GET() {
  try {
    // 1. Authenticate user
    const session = await requireAuth()
    const workspaceId = await getCurrentWorkspaceId()

    if (!workspaceId) {
      return NextResponse.json(
        { error: 'No workspace selected' },
        { status: 400 }
      )
    }

    const userId = session.user.id

    // 2. Fetch earned achievements
    const earnedAchievements = await getUserAchievements(workspaceId, userId)
    const earnedTypes = new Set(earnedAchievements.map(a => a.achievement_type))

    // 3. Fetch current stats for progress calculation
    const [stats, streak] = await Promise.all([
      getUserReviewStats(workspaceId, userId, 'alltime'),
      getUserStreak(workspaceId, userId),
    ])

    // 4. Build achievement list with progress
    const achievements: AchievementProgress[] = []

    for (const [type, config] of Object.entries(ACHIEVEMENT_THRESHOLDS)) {
      const achievementType = type as AchievementType
      const earned = earnedAchievements.find(a => a.achievement_type === type)

      if (earned) {
        achievements.push({
          type,
          name: config.name,
          description: config.description,
          earned: true,
          earnedAt: earned.earned_at,
        })
      } else {
        // Calculate progress
        const progress = calculateProgress(achievementType, stats, streak, config.milestone)
        achievements.push({
          type,
          name: config.name,
          description: config.description,
          earned: false,
          progress,
        })
      }
    }

    // 5. Sort: earned first (by date desc), then unearned (by progress desc)
    achievements.sort((a, b) => {
      if (a.earned && b.earned) {
        return new Date(b.earnedAt!).getTime() - new Date(a.earnedAt!).getTime()
      }
      if (a.earned) return -1
      if (b.earned) return 1
      return (b.progress?.percentage ?? 0) - (a.progress?.percentage ?? 0)
    })

    return NextResponse.json({
      achievements,
      stats: {
        totalReviews: stats.totalReviews,
        acceptanceRate: stats.acceptanceRate,
        currentStreak: streak?.current_streak ?? 0,
        longestStreak: streak?.longest_streak ?? 0,
      },
    })
  } catch (error) {
    console.error('[Achievements] Error:', error)

    if (error instanceof Error && error.message.includes('Unauthorized')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    return NextResponse.json(
      { error: 'Failed to load achievements' },
      { status: 500 }
    )
  }
}

function calculateProgress(
  type: AchievementType,
  stats: { totalReviews: number; acceptanceRate: number },
  streak: { current_streak: number; longest_streak: number } | null,
  milestone: number
): { current: number; target: number; percentage: number } {
  let current = 0
  const target = milestone

  // Review count achievements
  if (type.startsWith('REVIEWS_')) {
    current = stats.totalReviews
  }
  // Streak achievements
  else if (type.startsWith('STREAK_')) {
    current = Math.max(streak?.current_streak ?? 0, streak?.longest_streak ?? 0)
  }
  // Quality star (acceptance rate)
  else if (type === 'QUALITY_STAR') {
    // For quality star, check both min reviews and acceptance rate
    // Show progress as acceptance rate if reviews met, otherwise show review progress
    if (stats.totalReviews >= 20) {
      current = stats.acceptanceRate
    } else {
      // Show reviews progress until they reach 20
      current = stats.totalReviews
      return {
        current,
        target: 20,
        percentage: Math.min(100, Math.round((current / 20) * 100)),
      }
    }
  }

  const percentage = Math.min(100, Math.round((current / target) * 100))
  return { current, target, percentage }
}
