import { createServerSupabaseClient, createSupabaseAdminClient } from '@/lib/supabase/server'
import type { Json } from '@/lib/db/database.types'

// ============================================================================
// Types (will be auto-generated after migration runs)
// ============================================================================

export interface WorkspaceDailyMetrics {
  id: string
  workspace_id: string
  metric_date: string
  total_reviews: number
  yes_votes: number
  no_votes: number
  acceptance_rate: number | null
  title_reviews: number
  title_yes_votes: number
  description_reviews: number
  description_yes_votes: number
  acceptance_criteria_reviews: number
  acceptance_criteria_yes_votes: number
  unique_reviewers: number
  suggestions_shown: number
  suggestions_accepted: number
  created_at: string
  updated_at: string
}

export interface UserDailyMetrics {
  id: string
  workspace_id: string
  user_id: string
  metric_date: string
  reviews_completed: number
  yes_votes: number
  no_votes: number
  current_streak: number
  longest_streak: number
  created_at: string
  updated_at: string
}

export interface UserStreak {
  id: string
  workspace_id: string
  user_id: string
  current_streak: number
  streak_start_date: string | null
  last_activity_date: string | null
  longest_streak: number
  longest_streak_start: string | null
  longest_streak_end: string | null
  created_at: string
  updated_at: string
}

export interface UserAchievement {
  id: string
  workspace_id: string
  user_id: string
  achievement_type: string
  achievement_name: string
  achievement_description: string | null
  earned_at: string
  metadata: Record<string, unknown> | null
}

export interface QualityPattern {
  id: string
  workspace_id: string
  pattern_type: string
  pattern_name: string
  description: string | null
  occurrence_count: number
  last_seen_at: string | null
  field_distribution: Record<string, number>
  guidance_text: string | null
  example_candidate_ids: string[]
  created_at: string
  updated_at: string
}

export type FieldType = 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA'

export type Period = 'week' | 'month' | 'alltime'

// ============================================================================
// Analytics Dashboard Data
// ============================================================================

export interface AnalyticsSummary {
  acceptanceRate: number
  totalReviews: number
  qualityImprovement: number // % change from previous period
  currentStreak: number
  uniqueReviewers: number
}

export interface FieldQuality {
  field: FieldType
  reviews: number
  acceptanceRate: number
}

export interface TrendDataPoint {
  date: string
  acceptanceRate: number
  totalReviews: number
}

/**
 * Get analytics summary for dashboard (workspace-scoped)
 */
export async function getAnalyticsSummary(
  workspaceId: string,
  userId: string,
  period: Period = 'week'
): Promise<AnalyticsSummary> {
  const supabase = await createServerSupabaseClient()

  const { startDate, previousStartDate } = getPeriodDates(period)

  // Get current period metrics
  const { data: currentMetrics, error: currentError } = await supabase
    .from('workspace_daily_metrics')
    .select('*')
    .eq('workspace_id', workspaceId)
    .gte('metric_date', startDate)

  if (currentError) {
    throw new Error(`Failed to get current metrics: ${currentError.message}`)
  }

  // Get previous period metrics for comparison
  const { data: previousMetrics, error: previousError } = await supabase
    .from('workspace_daily_metrics')
    .select('*')
    .eq('workspace_id', workspaceId)
    .gte('metric_date', previousStartDate)
    .lt('metric_date', startDate)

  if (previousError) {
    throw new Error(`Failed to get previous metrics: ${previousError.message}`)
  }

  // Calculate aggregates
  const current = aggregateMetrics(currentMetrics as WorkspaceDailyMetrics[])
  const previous = aggregateMetrics(previousMetrics as WorkspaceDailyMetrics[])

  // Get user's current streak
  const { data: streakData } = await supabase
    .from('user_streaks')
    .select('current_streak')
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
    .single()

  const qualityImprovement = previous.acceptanceRate > 0
    ? Math.round(((current.acceptanceRate - previous.acceptanceRate) / previous.acceptanceRate) * 100)
    : 0

  return {
    acceptanceRate: current.acceptanceRate,
    totalReviews: current.totalReviews,
    qualityImprovement,
    currentStreak: (streakData as UserStreak | null)?.current_streak ?? 0,
    uniqueReviewers: current.uniqueReviewers,
  }
}

/**
 * Get quality breakdown by field type (workspace-scoped)
 */
export async function getFieldQualityBreakdown(
  workspaceId: string,
  period: Period = 'month'
): Promise<FieldQuality[]> {
  const supabase = await createServerSupabaseClient()

  const { startDate } = getPeriodDates(period)

  const { data, error } = await supabase
    .from('workspace_daily_metrics')
    .select('*')
    .eq('workspace_id', workspaceId)
    .gte('metric_date', startDate)

  if (error) {
    throw new Error(`Failed to get field quality: ${error.message}`)
  }

  const metrics = data as WorkspaceDailyMetrics[]

  // Aggregate by field type
  const titleReviews = metrics.reduce((sum, m) => sum + m.title_reviews, 0)
  const titleYes = metrics.reduce((sum, m) => sum + m.title_yes_votes, 0)

  const descReviews = metrics.reduce((sum, m) => sum + m.description_reviews, 0)
  const descYes = metrics.reduce((sum, m) => sum + m.description_yes_votes, 0)

  const acReviews = metrics.reduce((sum, m) => sum + m.acceptance_criteria_reviews, 0)
  const acYes = metrics.reduce((sum, m) => sum + m.acceptance_criteria_yes_votes, 0)

  return [
    {
      field: 'TITLE',
      reviews: titleReviews,
      acceptanceRate: titleReviews > 0 ? Math.round((titleYes / titleReviews) * 100) : 0,
    },
    {
      field: 'DESCRIPTION',
      reviews: descReviews,
      acceptanceRate: descReviews > 0 ? Math.round((descYes / descReviews) * 100) : 0,
    },
    {
      field: 'ACCEPTANCE_CRITERIA',
      reviews: acReviews,
      acceptanceRate: acReviews > 0 ? Math.round((acYes / acReviews) * 100) : 0,
    },
  ]
}

/**
 * Get quality trend data for chart (workspace-scoped)
 */
export async function getQualityTrend(
  workspaceId: string,
  period: Period = 'month'
): Promise<TrendDataPoint[]> {
  const supabase = await createServerSupabaseClient()

  const { startDate } = getPeriodDates(period)

  const { data, error } = await supabase
    .from('workspace_daily_metrics')
    .select('metric_date, acceptance_rate, total_reviews')
    .eq('workspace_id', workspaceId)
    .gte('metric_date', startDate)
    .order('metric_date', { ascending: true })

  if (error) {
    throw new Error(`Failed to get quality trend: ${error.message}`)
  }

  return (data as Pick<WorkspaceDailyMetrics, 'metric_date' | 'acceptance_rate' | 'total_reviews'>[]).map(row => ({
    date: row.metric_date,
    acceptanceRate: row.acceptance_rate ?? 0,
    totalReviews: row.total_reviews,
  }))
}

// ============================================================================
// User Metrics
// ============================================================================

/**
 * Get user's review stats (workspace-scoped)
 */
export async function getUserReviewStats(
  workspaceId: string,
  userId: string,
  period: Period = 'alltime'
): Promise<{
  totalReviews: number
  yesVotes: number
  noVotes: number
  acceptanceRate: number
}> {
  const supabase = await createServerSupabaseClient()

  let query = supabase
    .from('user_daily_metrics')
    .select('reviews_completed, yes_votes, no_votes')
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)

  if (period !== 'alltime') {
    const { startDate } = getPeriodDates(period)
    query = query.gte('metric_date', startDate)
  }

  const { data, error } = await query

  if (error) {
    throw new Error(`Failed to get user review stats: ${error.message}`)
  }

  const metrics = data as Pick<UserDailyMetrics, 'reviews_completed' | 'yes_votes' | 'no_votes'>[]
  const totalReviews = metrics.reduce((sum, m) => sum + m.reviews_completed, 0)
  const yesVotes = metrics.reduce((sum, m) => sum + m.yes_votes, 0)
  const noVotes = metrics.reduce((sum, m) => sum + m.no_votes, 0)

  return {
    totalReviews,
    yesVotes,
    noVotes,
    acceptanceRate: totalReviews > 0 ? Math.round((yesVotes / totalReviews) * 100) : 0,
  }
}

// ============================================================================
// Streak Management
// ============================================================================

/**
 * Get user's streak info (workspace-scoped)
 */
export async function getUserStreak(
  workspaceId: string,
  userId: string
): Promise<UserStreak | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('user_streaks')
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
    .single()

  if (error && error.code !== 'PGRST116') { // Not found is ok
    throw new Error(`Failed to get user streak: ${error.message}`)
  }

  return data as UserStreak | null
}

/**
 * Update user's streak after activity (workspace-scoped)
 * Called when user completes a review
 */
export async function updateUserStreak(
  workspaceId: string,
  userId: string
): Promise<UserStreak> {
  const supabase = createSupabaseAdminClient()
  const today = new Date().toISOString().split('T')[0]

  // Get current streak
  const { data: existing } = await supabase
    .from('user_streaks')
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
    .single()

  const streak = existing as UserStreak | null

  if (!streak) {
    // Create new streak record
    const { data, error } = await supabase
      .from('user_streaks')
      .insert({
        workspace_id: workspaceId,
        user_id: userId,
        current_streak: 1,
        streak_start_date: today,
        last_activity_date: today,
        longest_streak: 1,
        longest_streak_start: today,
        longest_streak_end: today,
      })
      .select()
      .single()

    if (error) throw new Error(`Failed to create streak: ${error.message}`)
    return data as UserStreak
  }

  // Already reviewed today
  if (streak.last_activity_date === today) {
    return streak
  }

  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayStr = yesterday.toISOString().split('T')[0]

  let newStreak: number
  let streakStart: string
  let longestStreak = streak.longest_streak
  let longestStart = streak.longest_streak_start
  let longestEnd = streak.longest_streak_end

  if (streak.last_activity_date === yesterdayStr) {
    // Continue streak
    newStreak = streak.current_streak + 1
    streakStart = streak.streak_start_date!
  } else {
    // Streak broken, start new
    newStreak = 1
    streakStart = today
  }

  // Update longest streak if current is longer
  if (newStreak > longestStreak) {
    longestStreak = newStreak
    longestStart = streakStart
    longestEnd = today
  }

  const { data, error } = await supabase
    .from('user_streaks')
    .update({
      current_streak: newStreak,
      streak_start_date: streakStart,
      last_activity_date: today,
      longest_streak: longestStreak,
      longest_streak_start: longestStart,
      longest_streak_end: longestEnd,
      updated_at: new Date().toISOString(),
    })
    .eq('id', streak.id)
    .select()
    .single()

  if (error) throw new Error(`Failed to update streak: ${error.message}`)
  return data as UserStreak
}

// ============================================================================
// Achievements
// ============================================================================

export const ACHIEVEMENT_THRESHOLDS = {
  REVIEWS_10: { milestone: 10, name: 'Getting Started', description: 'Complete 10 reviews' },
  REVIEWS_50: { milestone: 50, name: 'Regular Reviewer', description: 'Complete 50 reviews' },
  REVIEWS_100: { milestone: 100, name: 'Centurion', description: 'Complete 100 reviews' },
  REVIEWS_500: { milestone: 500, name: 'Review Champion', description: 'Complete 500 reviews' },
  STREAK_7: { milestone: 7, name: 'Week Warrior', description: 'Maintain a 7-day streak' },
  STREAK_30: { milestone: 30, name: 'Monthly Master', description: 'Maintain a 30-day streak' },
  QUALITY_STAR: { milestone: 90, name: 'Quality Star', description: 'Achieve 90%+ acceptance rate (min 20 reviews)' },
} as const

export type AchievementType = keyof typeof ACHIEVEMENT_THRESHOLDS

/**
 * Get user's achievements (workspace-scoped)
 */
export async function getUserAchievements(
  workspaceId: string,
  userId: string
): Promise<UserAchievement[]> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('user_achievements')
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
    .order('earned_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to get user achievements: ${error.message}`)
  }

  return data as UserAchievement[]
}

/**
 * Award achievement to user (workspace-scoped)
 * Returns the achievement if newly awarded, null if already exists
 */
export async function awardAchievement(
  workspaceId: string,
  userId: string,
  achievementType: AchievementType,
  metadata?: Record<string, unknown>
): Promise<UserAchievement | null> {
  const supabase = createSupabaseAdminClient()
  const config = ACHIEVEMENT_THRESHOLDS[achievementType]

  // Check if already awarded
  const { data: existing } = await supabase
    .from('user_achievements')
    .select('id')
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
    .eq('achievement_type', achievementType)
    .single()

  if (existing) {
    return null // Already awarded
  }

  const { data, error } = await supabase
    .from('user_achievements')
    .insert({
      workspace_id: workspaceId,
      user_id: userId,
      achievement_type: achievementType,
      achievement_name: config.name,
      achievement_description: config.description,
      metadata: metadata as Json | undefined,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to award achievement: ${error.message}`)
  }

  return data as UserAchievement
}

/**
 * Check and award achievements based on current stats
 */
export async function checkAndAwardAchievements(
  workspaceId: string,
  userId: string
): Promise<UserAchievement[]> {
  const newAchievements: UserAchievement[] = []

  // Get user stats
  const stats = await getUserReviewStats(workspaceId, userId, 'alltime')
  const streak = await getUserStreak(workspaceId, userId)

  // Check review milestones
  if (stats.totalReviews >= 10) {
    const a = await awardAchievement(workspaceId, userId, 'REVIEWS_10', { actual: stats.totalReviews })
    if (a) newAchievements.push(a)
  }
  if (stats.totalReviews >= 50) {
    const a = await awardAchievement(workspaceId, userId, 'REVIEWS_50', { actual: stats.totalReviews })
    if (a) newAchievements.push(a)
  }
  if (stats.totalReviews >= 100) {
    const a = await awardAchievement(workspaceId, userId, 'REVIEWS_100', { actual: stats.totalReviews })
    if (a) newAchievements.push(a)
  }
  if (stats.totalReviews >= 500) {
    const a = await awardAchievement(workspaceId, userId, 'REVIEWS_500', { actual: stats.totalReviews })
    if (a) newAchievements.push(a)
  }

  // Check streak milestones
  if (streak) {
    if (streak.current_streak >= 7 || streak.longest_streak >= 7) {
      const a = await awardAchievement(workspaceId, userId, 'STREAK_7', { streak: Math.max(streak.current_streak, streak.longest_streak) })
      if (a) newAchievements.push(a)
    }
    if (streak.current_streak >= 30 || streak.longest_streak >= 30) {
      const a = await awardAchievement(workspaceId, userId, 'STREAK_30', { streak: Math.max(streak.current_streak, streak.longest_streak) })
      if (a) newAchievements.push(a)
    }
  }

  // Check quality star (90%+ with min 20 reviews)
  if (stats.totalReviews >= 20 && stats.acceptanceRate >= 90) {
    const a = await awardAchievement(workspaceId, userId, 'QUALITY_STAR', {
      acceptanceRate: stats.acceptanceRate,
      totalReviews: stats.totalReviews,
    })
    if (a) newAchievements.push(a)
  }

  return newAchievements
}

// ============================================================================
// Quality Patterns
// ============================================================================

/**
 * Get top quality patterns (workspace-scoped)
 */
export async function getTopQualityPatterns(
  workspaceId: string,
  limit = 5
): Promise<QualityPattern[]> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('quality_patterns')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('occurrence_count', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to get quality patterns: ${error.message}`)
  }

  return data as QualityPattern[]
}

/**
 * Pattern info for NLP-detected patterns
 */
const PATTERN_INFO: Record<string, { name: string; description: string; guidance: string }> = {
  VAGUE_LANGUAGE: {
    name: 'Vague Language',
    description: 'Content uses imprecise terms that lack measurable criteria',
    guidance: 'Replace vague terms like "improve", "fast", "better" with specific, measurable criteria. For example, instead of "fast response time", say "response time under 200ms".',
  },
  MISSING_CONTEXT: {
    name: 'Missing Context',
    description: 'Content is too brief to understand the requirement',
    guidance: 'Provide more context about the problem being solved, who it affects, and why it matters. Include background information and expected outcomes.',
  },
  TOO_BROAD: {
    name: 'Scope Too Broad',
    description: 'Content describes multiple features or an unclear scope',
    guidance: 'Break down large requirements into smaller, focused user stories. Each story should deliver a single piece of value that can be completed in one sprint.',
  },
  UNTESTABLE: {
    name: 'Untestable Criteria',
    description: 'Acceptance criteria cannot be objectively verified',
    guidance: 'Use the Given/When/Then format or include specific conditions that can be checked. Include edge cases and specify what "done" looks like.',
  },
  IMPLEMENTATION_DETAIL: {
    name: 'Implementation Detail',
    description: 'Content specifies technical implementation rather than business need',
    guidance: 'Focus on the "what" and "why", not the "how". Requirements should describe business value, not technical solutions. Let the development team decide implementation.',
  },
  MISSING_ACCEPTANCE_CRITERIA: {
    name: 'Missing Acceptance Criteria',
    description: 'No clear acceptance criteria defined',
    guidance: 'Add specific, testable acceptance criteria. Each criterion should be independently verifiable and cover both happy path and edge cases.',
  },
  LOW_READABILITY: {
    name: 'Low Readability',
    description: 'Content is difficult to understand due to complex language',
    guidance: 'Use shorter sentences and simpler words. Aim for a reading level that all stakeholders can understand. Avoid jargon unless necessary.',
  },
}

export interface PatternClassification {
  type: string
  confidence: number
  evidence: string[]
  fieldType: string
}

/**
 * Record patterns from an LLM suggestion report (NLP-based detection)
 */
export async function recordPatternsFromReport(
  workspaceId: string,
  candidateId: string,
  classifications: PatternClassification[]
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  for (const classification of classifications) {
    // Skip low-confidence patterns
    if (classification.confidence < 0.5) {
      continue
    }

    // Check if pattern already exists
    const { data: existing } = await supabase
      .from('quality_patterns')
      .select('id, occurrence_count, example_candidate_ids, field_distribution')
      .eq('workspace_id', workspaceId)
      .eq('pattern_type', classification.type)
      .single()

    if (existing) {
      // Update existing pattern
      const exampleIds = (existing.example_candidate_ids as string[]) || []
      if (!exampleIds.includes(candidateId) && exampleIds.length < 10) {
        exampleIds.push(candidateId)
      }

      const fieldDist = (existing.field_distribution || {}) as Record<string, number>
      fieldDist[classification.fieldType] = (fieldDist[classification.fieldType] || 0) + 1

      await supabase
        .from('quality_patterns')
        .update({
          occurrence_count: existing.occurrence_count + 1,
          last_seen_at: new Date().toISOString(),
          example_candidate_ids: exampleIds,
          field_distribution: fieldDist,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing.id)
    } else {
      // Create new pattern
      const info = PATTERN_INFO[classification.type] || {
        name: classification.type,
        description: 'Quality issue detected',
        guidance: 'Review and improve this aspect of the requirement.',
      }

      await supabase
        .from('quality_patterns')
        .insert({
          workspace_id: workspaceId,
          pattern_type: classification.type,
          pattern_name: info.name,
          description: info.description,
          guidance_text: info.guidance,
          occurrence_count: 1,
          last_seen_at: new Date().toISOString(),
          example_candidate_ids: [candidateId],
          field_distribution: { [classification.fieldType]: 1 },
        })
    }
  }
}

// ============================================================================
// Metrics Upsert (for aggregation service)
// ============================================================================

/**
 * Upsert workspace daily metrics (used by aggregation service)
 */
export async function upsertWorkspaceDailyMetrics(
  data: Omit<WorkspaceDailyMetrics, 'id' | 'created_at' | 'updated_at'>
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('workspace_daily_metrics')
    .upsert(
      {
        ...data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'workspace_id,metric_date' }
    )

  if (error) {
    throw new Error(`Failed to upsert workspace daily metrics: ${error.message}`)
  }
}

/**
 * Upsert user daily metrics (used by aggregation service)
 */
export async function upsertUserDailyMetrics(
  data: Omit<UserDailyMetrics, 'id' | 'created_at' | 'updated_at'>
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('user_daily_metrics')
    .upsert(
      {
        ...data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'workspace_id,user_id,metric_date' }
    )

  if (error) {
    throw new Error(`Failed to upsert user daily metrics: ${error.message}`)
  }
}

// ============================================================================
// Helpers
// ============================================================================

function getPeriodDates(period: Period): { startDate: string; previousStartDate: string } {
  const now = new Date()
  let startDate: Date
  let previousStartDate: Date

  switch (period) {
    case 'week':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      previousStartDate = new Date(startDate.getTime() - 7 * 24 * 60 * 60 * 1000)
      break
    case 'month':
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      previousStartDate = new Date(startDate.getTime() - 30 * 24 * 60 * 60 * 1000)
      break
    default:
      // alltime - use a far past date
      startDate = new Date('2020-01-01')
      previousStartDate = new Date('2019-01-01')
  }

  return {
    startDate: startDate.toISOString().split('T')[0],
    previousStartDate: previousStartDate.toISOString().split('T')[0],
  }
}

function aggregateMetrics(metrics: WorkspaceDailyMetrics[]): {
  acceptanceRate: number
  totalReviews: number
  uniqueReviewers: number
} {
  if (metrics.length === 0) {
    return { acceptanceRate: 0, totalReviews: 0, uniqueReviewers: 0 }
  }

  const totalReviews = metrics.reduce((sum, m) => sum + m.total_reviews, 0)
  const yesVotes = metrics.reduce((sum, m) => sum + m.yes_votes, 0)
  const uniqueReviewers = Math.max(...metrics.map(m => m.unique_reviewers))

  return {
    acceptanceRate: totalReviews > 0 ? Math.round((yesVotes / totalReviews) * 100) : 0,
    totalReviews,
    uniqueReviewers,
  }
}
