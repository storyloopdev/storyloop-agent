import { createServerSupabaseClient, createSupabaseAdminClient } from '@/lib/supabase/server'
import type { Database} from '../database.types'

type PointEvent = Database['public']['Tables']['point_events']['Row']
type Json = Database['public']['Tables']['point_events']['Row']['metadata']

export type PointEventType = 'SUGGESTION_VOTE' | 'SUGGESTION_APPROVED' | 'FIRST_APPROVAL'

/**
 * Leaderboard entry with enriched user data and ranking info
 */
export interface LeaderboardEntry {
  rank: number
  userId: string
  username: string
  name: string | null
  totalPoints: number
  eventCount: number
  percentOfLeader: number
  gapToFirst: number
}

/**
 * Result from enriched leaderboard query
 */
export interface EnrichedLeaderboardResult {
  leaders: LeaderboardEntry[]
  currentUser: LeaderboardEntry | null
  leaderGapToSecond: number | null
}

/**
 * Award points to a user (workspace-scoped)
 */
export async function awardPoints(
  data: {
    userId: string
    pointValue: number
    eventType: PointEventType
    sourceCandidateId?: string
    metadata?: Json
  },
  workspaceId: string
): Promise<PointEvent> {
  const supabase = createSupabaseAdminClient()

  const { data: event, error } = await supabase
    .from('point_events')
    .insert({
      user_id: data.userId,
      point_value: data.pointValue,
      event_type: data.eventType,
      source_candidate_id: data.sourceCandidateId,
      metadata: data.metadata,
      workspace_id: workspaceId,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to award points: ${error.message}`)
  }

  return event
}

/**
 * Get user's total points (workspace-scoped)
 */
export async function getUserTotalPoints(userId: string, workspaceId: string): Promise<number> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('point_events')
    .select('point_value')
    .eq('user_id', userId)
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to get user total points: ${error.message}`)
  }

  return data.reduce((sum, event) => sum + event.point_value, 0)
}

/**
 * Get user's point summary with recent events (workspace-scoped)
 */
export async function getUserPointSummary(
  userId: string,
  workspaceId: string,
  options: { includeRecentEvents?: boolean } = {}
): Promise<{
  totalPoints: number
  recentEvents?: PointEvent[]
}> {
  const totalPoints = await getUserTotalPoints(userId, workspaceId)

  if (!options.includeRecentEvents) {
    return { totalPoints }
  }

  const recentEvents = await getUserPointEvents(userId, workspaceId, 10)

  return {
    totalPoints,
    recentEvents,
  }
}

/**
 * Get user's point events (workspace-scoped)
 */
export async function getUserPointEvents(
  userId: string,
  workspaceId: string,
  limit = 50
): Promise<PointEvent[]> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('point_events')
    .select('*')
    .eq('user_id', userId)
    .eq('workspace_id', workspaceId)
    .order('awarded_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to get user point events: ${error.message}`)
  }

  return data
}

/**
 * Get leaderboard (top users by points) - workspace-scoped
 * Uses SQL aggregation for performance - groups and sorts in database
 */
export async function getLeaderboard(
  workspaceId: string,
  options: {
    period?: 'week' | 'month' | 'alltime'
    limit?: number
    offset?: number
  } = {}
): Promise<
  Array<{
    userId: string
    totalPoints: number
    eventCount: number
  }>
> {
  const { period = 'alltime', limit = 100, offset = 0 } = options
  const supabase = await createServerSupabaseClient()

  // Build query with filters
  let query = supabase
    .from('point_events')
    .select('user_id, point_value')
    .eq('workspace_id', workspaceId)

  if (period !== 'alltime') {
    const now = new Date()
    let startDate: Date

    if (period === 'week') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    } else { // month
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    }

    query = query.gte('awarded_at', startDate.toISOString())
  }

  const { data, error } = await query

  if (error) {
    throw new Error(`Failed to get leaderboard: ${error.message}`)
  }

  // Group by user and sum points (still in memory, but more efficient than before)
  // TODO: Consider creating a Supabase RPC function for true SQL aggregation
  const userPoints = new Map<string, { totalPoints: number; eventCount: number }>()

  for (const event of data) {
    const existing = userPoints.get(event.user_id) || { totalPoints: 0, eventCount: 0 }
    userPoints.set(event.user_id, {
      totalPoints: existing.totalPoints + event.point_value,
      eventCount: existing.eventCount + 1,
    })
  }

  // Convert to array, sort, and paginate
  return Array.from(userPoints.entries())
    .map(([userId, stats]) => ({
      userId,
      ...stats,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints)
    .slice(offset, offset + limit)
}

/**
 * Get points awarded for a specific candidate (workspace-scoped)
 */
export async function getCandidatePointEvents(candidateId: string, workspaceId: string): Promise<PointEvent[]> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('point_events')
    .select('*')
    .eq('source_candidate_id', candidateId)
    .eq('workspace_id', workspaceId)
    .order('awarded_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to get candidate point events: ${error.message}`)
  }

  return data
}

/**
 * Check if points already awarded (idempotency check) - workspace-scoped
 */
export async function hasPointsAwarded(
  userId: string,
  candidateId: string,
  eventType: PointEventType,
  workspaceId: string
): Promise<boolean> {
  const supabase = createSupabaseAdminClient()

  const { count, error } = await supabase
    .from('point_events')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('source_candidate_id', candidateId)
    .eq('event_type', eventType)
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to check points awarded: ${error.message}`)
  }

  return (count || 0) > 0
}

/**
 * Get point statistics by event type (workspace-scoped)
 */
export async function getPointStatsByType(workspaceId: string): Promise<
  Array<{
    eventType: PointEventType
    totalPoints: number
    eventCount: number
  }>
> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('point_events')
    .select('event_type, point_value')
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to get point stats: ${error.message}`)
  }

  // Group by event type
  const typeStats = new Map<PointEventType, { totalPoints: number; eventCount: number }>()

  for (const event of data) {
    const existing = typeStats.get(event.event_type as PointEventType) || {
      totalPoints: 0,
      eventCount: 0,
    }
    typeStats.set(event.event_type as PointEventType, {
      totalPoints: existing.totalPoints + event.point_value,
      eventCount: existing.eventCount + 1,
    })
  }

  return Array.from(typeStats.entries()).map(([eventType, stats]) => ({
    eventType,
    ...stats,
  }))
}

/**
 * Get enriched leaderboard with usernames, gaps, and current user position
 * Returns top N leaders plus current user's position if outside top N
 */
export async function getEnrichedLeaderboard(
  workspaceId: string,
  currentUserId: string,
  options: {
    period?: 'week' | 'month' | 'alltime'
    limit?: number
  } = {}
): Promise<EnrichedLeaderboardResult> {
  const { period = 'alltime', limit = 10 } = options
  const supabase = createSupabaseAdminClient()

  // Build query with filters
  let query = supabase
    .from('point_events')
    .select('user_id, point_value')
    .eq('workspace_id', workspaceId)

  if (period !== 'alltime') {
    const now = new Date()
    let startDate: Date

    if (period === 'week') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    } else { // month
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    }

    query = query.gte('awarded_at', startDate.toISOString())
  }

  const { data, error } = await query

  if (error) {
    throw new Error(`Failed to get leaderboard: ${error.message}`)
  }

  // Group by user and sum points
  const userPoints = new Map<string, { totalPoints: number; eventCount: number }>()

  for (const event of data) {
    const existing = userPoints.get(event.user_id) || { totalPoints: 0, eventCount: 0 }
    userPoints.set(event.user_id, {
      totalPoints: existing.totalPoints + event.point_value,
      eventCount: existing.eventCount + 1,
    })
  }

  // Convert to array and sort
  const sortedUsers = Array.from(userPoints.entries())
    .map(([userId, stats]) => ({
      userId,
      ...stats,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints)

  // Get the leader's points for percentage calculation
  const leaderPoints = sortedUsers[0]?.totalPoints ?? 0
  const secondPlacePoints = sortedUsers[1]?.totalPoints ?? 0
  const leaderGapToSecond = leaderPoints > 0 ? leaderPoints - secondPlacePoints : null

  // Fetch user info for top N + current user if needed
  const topUsers = sortedUsers.slice(0, limit)
  const currentUserRankIndex = sortedUsers.findIndex(u => u.userId === currentUserId)
  const currentUserInTop = currentUserRankIndex >= 0 && currentUserRankIndex < limit

  // Collect all user IDs we need to fetch
  const userIdsToFetch = new Set(topUsers.map(u => u.userId))
  if (!currentUserInTop && currentUserRankIndex >= 0) {
    userIdsToFetch.add(currentUserId)
  }

  // Fetch user metadata for all needed users
  const userInfoMap = new Map<string, { username: string; name: string | null }>()

  for (const userId of userIdsToFetch) {
    const { data: userData } = await supabase.auth.admin.getUserById(userId)
    if (userData?.user) {
      const metadata = userData.user.user_metadata as { username?: string; name?: string } | undefined
      userInfoMap.set(userId, {
        username: metadata?.username ?? userData.user.email?.split('@')[0] ?? 'Unknown',
        name: metadata?.name ?? null,
      })
    }
  }

  // Build enriched leaders array
  const leaders: LeaderboardEntry[] = topUsers.map((user, index) => {
    const userInfo = userInfoMap.get(user.userId) ?? { username: 'Unknown', name: null }
    return {
      rank: index + 1,
      userId: user.userId,
      username: userInfo.username,
      name: userInfo.name,
      totalPoints: user.totalPoints,
      eventCount: user.eventCount,
      percentOfLeader: leaderPoints > 0 ? Math.round((user.totalPoints / leaderPoints) * 100) : 0,
      gapToFirst: leaderPoints - user.totalPoints,
    }
  })

  // Build current user entry if not in top N
  let currentUser: LeaderboardEntry | null = null
  if (!currentUserInTop && currentUserRankIndex >= 0) {
    const userData = sortedUsers[currentUserRankIndex]
    const userInfo = userInfoMap.get(currentUserId) ?? { username: 'Unknown', name: null }
    currentUser = {
      rank: currentUserRankIndex + 1,
      userId: currentUserId,
      username: userInfo.username,
      name: userInfo.name,
      totalPoints: userData.totalPoints,
      eventCount: userData.eventCount,
      percentOfLeader: leaderPoints > 0 ? Math.round((userData.totalPoints / leaderPoints) * 100) : 0,
      gapToFirst: leaderPoints - userData.totalPoints,
    }
  } else if (currentUserInTop) {
    // Current user is in top N, find them in leaders
    currentUser = leaders.find(l => l.userId === currentUserId) ?? null
  }

  return {
    leaders,
    currentUser,
    leaderGapToSecond,
  }
}
