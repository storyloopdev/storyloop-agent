/**
 * Server-Side Analytics Functions
 *
 * Direct Tinybird fetches for server components.
 * These replace SWR hooks for server-first architecture.
 *
 * Benefits:
 * - No client-side JS (smaller bundle)
 * - No API route overhead
 * - Persistent caching via unstable_cache (5 min TTL)
 * - Type-safe with graceful error handling
 */

import 'server-only'

import { unstable_cache } from 'next/cache'

import {
  isCircuitOpen,
  recordSuccess,
  recordFailure,
} from './circuit-breaker'
import { checkTinybirdRateLimit } from './rate-limiter'

import type {
  DateRange,
  AnalyticsSummary,
  QualityTrendPoint,
  FieldBreakdown,
  UserEngagement,
  TinybirdResponse,
  AIUsageSummary,
  AIUsageTrendPoint,
  ActiveUsersTrendPoint,
} from './types'
import { getDateRangeStart } from './types'
import {
  getUserAchievements,
  getUserReviewStats,
  getUserStreak,
  ACHIEVEMENT_THRESHOLDS,
  type AchievementType,
} from '@/lib/db/queries/analytics'
import { listWorkspaceMembers } from '@/lib/db/queries/workspaces'

// =============================================================================
// Configuration
// =============================================================================

function getTinybirdConfig() {
  const host = process.env.NEXT_PUBLIC_TINYBIRD_HOST
  const token = process.env.TINYBIRD_ADMIN_TOKEN

  if (!host || !token) {
    throw new Error('Tinybird not configured')
  }

  return { host, token }
}

// =============================================================================
// Core Fetch Helper
// =============================================================================

async function fetchTinybird<T>(
  endpoint: string,
  params: Record<string, string>
): Promise<T[]> {
  // Check application-wide rate limit first (proactive protection)
  const rateLimit = await checkTinybirdRateLimit()
  if (!rateLimit.allowed) {
    throw new Error(
      `Tinybird daily limit reached (resets at ${rateLimit.resetAt.toLocaleTimeString()})`
    )
  }

  // Check circuit breaker - fail fast if we've seen 429s recently
  if (isCircuitOpen()) {
    throw new Error('Analytics temporarily unavailable (rate limited)')
  }

  const { host, token } = getTinybirdConfig()

  const searchParams = new URLSearchParams(params)
  const url = new URL(`/v0/pipes/${endpoint}.json`, host)
  url.search = searchParams.toString()

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    // Disable fetch-level cache - using unstable_cache at function level instead
    cache: 'no-store',
  })

  if (!response.ok) {
    recordFailure(response.status)
    throw new Error(`Analytics query failed: ${endpoint} (${response.status})`)
  }

  recordSuccess()
  const data: TinybirdResponse<T> = await response.json()
  return data.data
}

// =============================================================================
// Analytics Summary
// =============================================================================

export const fetchAnalyticsSummary = unstable_cache(
  async (
    workspaceId: string,
    dateRange: DateRange = '30D'
  ): Promise<AnalyticsSummary | null> => {
    const data = await fetchTinybird<AnalyticsSummary>('analytics_summary', {
      workspace_id: workspaceId,
      start_date: getDateRangeStart(dateRange),
    })
    return data[0] ?? null
  },
  ['tinybird', 'analytics-summary'],
  { revalidate: 300, tags: ['analytics'] }
)

// =============================================================================
// Quality Trend
// =============================================================================

export const fetchQualityTrend = unstable_cache(
  async (
    workspaceId: string,
    dateRange: DateRange = '30D',
    limit = 30
  ): Promise<QualityTrendPoint[]> => {
    return fetchTinybird<QualityTrendPoint>('quality_trend', {
      workspace_id: workspaceId,
      start_date: getDateRangeStart(dateRange),
      limit: String(limit),
    })
  },
  ['tinybird', 'quality-trend'],
  { revalidate: 300, tags: ['analytics'] }
)

// =============================================================================
// Field Breakdown
// =============================================================================

export const fetchFieldBreakdown = unstable_cache(
  async (
    workspaceId: string,
    dateRange: DateRange = '30D'
  ): Promise<FieldBreakdown[]> => {
    return fetchTinybird<FieldBreakdown>('field_breakdown', {
      workspace_id: workspaceId,
      start_date: getDateRangeStart(dateRange),
    })
  },
  ['tinybird', 'field-breakdown'],
  { revalidate: 300, tags: ['analytics'] }
)

// =============================================================================
// User Engagement (Leaderboard)
// =============================================================================

// Internal uncached version for composition
async function _fetchUserEngagement(
  workspaceId: string,
  dateRange: DateRange,
  limit: number
): Promise<UserEngagement[]> {
  return fetchTinybird<UserEngagement>('user_engagement', {
    workspace_id: workspaceId,
    start_date: getDateRangeStart(dateRange),
    limit: String(limit),
  })
}

export const fetchUserEngagement = unstable_cache(
  async (
    workspaceId: string,
    dateRange: DateRange = '30D',
    limit = 50
  ): Promise<UserEngagement[]> => {
    return _fetchUserEngagement(workspaceId, dateRange, limit)
  },
  ['tinybird', 'user-engagement'],
  { revalidate: 300, tags: ['analytics'] }
)

// =============================================================================
// Enriched User Engagement (with real names)
// =============================================================================

export interface EnrichedUserEngagement extends UserEngagement {
  name: string
  email: string
}

export const fetchUserEngagementWithNames = unstable_cache(
  async (
    workspaceId: string,
    dateRange: DateRange = '30D',
    limit = 50
  ): Promise<EnrichedUserEngagement[]> => {
    // Use uncached internal function to avoid nested caching
    const [engagement, members] = await Promise.all([
      _fetchUserEngagement(workspaceId, dateRange, limit),
      listWorkspaceMembers(workspaceId),
    ])

    // Create lookup map for O(1) access
    const memberMap = new Map(
      members.map((m) => [m.userId, { name: m.name, email: m.email }])
    )

    return engagement.map((user) => ({
      ...user,
      name: memberMap.get(user.user_id)?.name || 'Unknown User',
      email: memberMap.get(user.user_id)?.email || '',
    }))
  },
  ['tinybird', 'user-engagement-with-names'],
  { revalidate: 300, tags: ['analytics'] }
)

// =============================================================================
// Achievements (Supabase-based, not Tinybird)
// =============================================================================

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

export interface UserStats {
  totalReviews: number
  acceptanceRate: number
  currentStreak: number
  longestStreak: number
}

export interface AchievementsData {
  achievements: AchievementProgress[]
  stats: UserStats
}

export async function fetchAchievements(
  workspaceId: string,
  userId: string
): Promise<AchievementsData> {
  // Fetch earned achievements
  const earnedAchievements = await getUserAchievements(workspaceId, userId)

  // Fetch current stats for progress calculation
  const [stats, streak] = await Promise.all([
    getUserReviewStats(workspaceId, userId, 'alltime'),
    getUserStreak(workspaceId, userId),
  ])

  // Build achievement list with progress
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

  // Sort: earned first (by date desc), then unearned (by progress desc)
  achievements.sort((a, b) => {
    if (a.earned && b.earned) {
      return new Date(b.earnedAt!).getTime() - new Date(a.earnedAt!).getTime()
    }
    if (a.earned) return -1
    if (b.earned) return 1
    return (b.progress?.percentage ?? 0) - (a.progress?.percentage ?? 0)
  })

  return {
    achievements,
    stats: {
      totalReviews: stats.totalReviews,
      acceptanceRate: stats.acceptanceRate,
      currentStreak: streak?.current_streak ?? 0,
      longestStreak: streak?.longest_streak ?? 0,
    },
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

// =============================================================================
// AI Usage (Operations Dashboard)
// =============================================================================

export const fetchAIUsageSummary = unstable_cache(
  async (
    workspaceId: string,
    dateRange: DateRange = '30D'
  ): Promise<AIUsageSummary | null> => {
    const data = await fetchTinybird<AIUsageSummary>('ai_usage_summary', {
      workspace_id: workspaceId,
      start_date: getDateRangeStart(dateRange),
    })
    return data[0] ?? null
  },
  ['tinybird', 'ai-usage-summary'],
  { revalidate: 300, tags: ['analytics'] }
)

export const fetchAIUsageTrend = unstable_cache(
  async (
    workspaceId: string,
    dateRange: DateRange = '30D',
    limit = 90
  ): Promise<AIUsageTrendPoint[]> => {
    return fetchTinybird<AIUsageTrendPoint>('ai_usage_trend', {
      workspace_id: workspaceId,
      start_date: getDateRangeStart(dateRange),
      limit: String(limit),
    })
  },
  ['tinybird', 'ai-usage-trend'],
  { revalidate: 300, tags: ['analytics'] }
)

export const fetchActiveUsersTrend = unstable_cache(
  async (
    workspaceId: string,
    dateRange: DateRange = '30D',
    limit = 90
  ): Promise<ActiveUsersTrendPoint[]> => {
    return fetchTinybird<ActiveUsersTrendPoint>('active_users_trend', {
      workspace_id: workspaceId,
      start_date: getDateRangeStart(dateRange),
      limit: String(limit),
    })
  },
  ['tinybird', 'active-users-trend'],
  { revalidate: 300, tags: ['analytics'] }
)
