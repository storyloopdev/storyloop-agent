// @ts-nocheck - Supabase type inference issue with insert/update operations
import { createSupabaseServerClient, createSupabaseAdminClient } from '../supabase'
import type { Database} from '../database.types'

type PointEvent = Database['public']['Tables']['point_events']['Row']
type PointEventInsert = Database['public']['Tables']['point_events']['Insert']

export type PointEventType = 'VOTE' | 'QUALITY_VOTE' | 'CONSENSUS' | 'STREAK'

/**
 * Award points to a user
 */
export async function awardPoints(data: {
  userId: string
  pointValue: number
  eventType: PointEventType
  sourceCandidateId?: string
  metadata?: any
}): Promise<PointEvent> {
  const supabase = createSupabaseAdminClient()

  const { data: event, error } = await supabase
    .from('point_events')
    .insert({
      user_id: data.userId,
      point_value: data.pointValue,
      event_type: data.eventType,
      source_candidate_id: data.sourceCandidateId,
      metadata: data.metadata,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to award points: ${error.message}`)
  }

  return event
}

/**
 * Get user's total points
 */
export async function getUserTotalPoints(userId: string): Promise<number> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('point_events')
    .select('point_value')
    .eq('user_id', userId)

  if (error) {
    throw new Error(`Failed to get user total points: ${error.message}`)
  }

  return data.reduce((sum, event) => sum + event.point_value, 0)
}

/**
 * Get user's point summary with recent events
 */
export async function getUserPointSummary(
  userId: string,
  options: { includeRecentEvents?: boolean } = {}
): Promise<{
  totalPoints: number
  recentEvents?: PointEvent[]
}> {
  const totalPoints = await getUserTotalPoints(userId)

  if (!options.includeRecentEvents) {
    return { totalPoints }
  }

  const recentEvents = await getUserPointEvents(userId, 10)

  return {
    totalPoints,
    recentEvents,
  }
}

/**
 * Get user's point events
 */
export async function getUserPointEvents(
  userId: string,
  limit = 50
): Promise<PointEvent[]> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('point_events')
    .select('*')
    .eq('user_id', userId)
    .order('awarded_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to get user point events: ${error.message}`)
  }

  return data
}

/**
 * Get leaderboard (top users by points)
 */
export async function getLeaderboard(options: {
  period?: 'week' | 'month' | 'alltime'
  limit?: number
  offset?: number
} = {}): Promise<
  Array<{
    userId: string
    totalPoints: number
    eventCount: number
  }>
> {
  const { period = 'alltime', limit = 100, offset = 0 } = options
  const supabase = await createSupabaseServerClient()

  let query = supabase
    .from('point_events')
    .select('user_id, point_value, awarded_at')

  // Apply period filter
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
 * Get points awarded for a specific candidate
 */
export async function getCandidatePointEvents(candidateId: string): Promise<PointEvent[]> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('point_events')
    .select('*')
    .eq('source_candidate_id', candidateId)
    .order('awarded_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to get candidate point events: ${error.message}`)
  }

  return data
}

/**
 * Check if points already awarded (idempotency check)
 */
export async function hasPointsAwarded(
  userId: string,
  candidateId: string,
  eventType: PointEventType
): Promise<boolean> {
  const supabase = createSupabaseAdminClient()

  const { count, error } = await supabase
    .from('point_events')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('source_candidate_id', candidateId)
    .eq('event_type', eventType)

  if (error) {
    throw new Error(`Failed to check points awarded: ${error.message}`)
  }

  return (count || 0) > 0
}

/**
 * Get point statistics by event type
 */
export async function getPointStatsByType(): Promise<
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
