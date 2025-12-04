import { createSupabaseAdminClient } from '@/lib/supabase/server'
import {
  upsertWorkspaceDailyMetrics,
  upsertUserDailyMetrics,
  updateUserStreak,
  checkAndAwardAchievements,
  type FieldType,
} from '@/lib/db/queries/analytics'

/**
 * Service for aggregating analytics metrics from raw data
 *
 * This service computes daily metrics from votes, review_actions, and candidates
 * and stores them in pre-aggregated tables for fast dashboard queries.
 */
export class MetricsAggregationService {
  /**
   * Aggregate metrics for a specific date and workspace
   * This should be called daily (e.g., via cron) for the previous day
   */
  async aggregateForDate(workspaceId: string, date: Date): Promise<void> {
    const dateStr = date.toISOString().split('T')[0]

    // Run workspace and user aggregations in parallel
    await Promise.all([
      this.aggregateWorkspaceMetrics(workspaceId, dateStr),
      this.aggregateUserMetrics(workspaceId, dateStr),
    ])
  }

  /**
   * Aggregate today's metrics (for real-time dashboard)
   * Can be called on-demand when viewing dashboard
   */
  async aggregateToday(workspaceId: string): Promise<void> {
    const today = new Date().toISOString().split('T')[0]
    await this.aggregateForDate(workspaceId, new Date(today))
  }

  /**
   * Backfill metrics for a date range
   * Useful for initial setup or fixing gaps
   */
  async backfillDateRange(
    workspaceId: string,
    startDate: Date,
    endDate: Date
  ): Promise<{ processed: number; errors: string[] }> {
    const errors: string[] = []
    let processed = 0

    const current = new Date(startDate)
    while (current <= endDate) {
      try {
        await this.aggregateForDate(workspaceId, new Date(current))
        processed++
      } catch (error) {
        errors.push(`${current.toISOString().split('T')[0]}: ${error}`)
      }
      current.setDate(current.getDate() + 1)
    }

    return { processed, errors }
  }

  /**
   * Aggregate workspace-level metrics for a date
   */
  private async aggregateWorkspaceMetrics(
    workspaceId: string,
    dateStr: string
  ): Promise<void> {
    const supabase = createSupabaseAdminClient()

    // Get all votes for this workspace on this date
    const startOfDay = `${dateStr}T00:00:00.000Z`
    const endOfDay = `${dateStr}T23:59:59.999Z`

    const { data: votes, error: votesError } = await supabase
      .from('votes')
      .select(`
        id,
        resolution,
        reviewer_id,
        candidate_id,
        candidates!inner (
          field
        )
      `)
      .eq('workspace_id', workspaceId)
      .gte('created_at', startOfDay)
      .lte('created_at', endOfDay)

    if (votesError) {
      throw new Error(`Failed to fetch votes: ${votesError.message}`)
    }

    // Calculate metrics
    const totalReviews = votes?.length ?? 0
    const yesVotes = votes?.filter(v => v.resolution === 'YES').length ?? 0
    const noVotes = votes?.filter(v => v.resolution === 'NO').length ?? 0

    // Field breakdown
    const fieldCounts = {
      TITLE: { reviews: 0, yes: 0 },
      DESCRIPTION: { reviews: 0, yes: 0 },
      ACCEPTANCE_CRITERIA: { reviews: 0, yes: 0 },
    }

    for (const vote of votes ?? []) {
      const field = (vote.candidates as unknown as { field: FieldType })?.field
      if (field && fieldCounts[field]) {
        fieldCounts[field].reviews++
        if (vote.resolution === 'YES') {
          fieldCounts[field].yes++
        }
      }
    }

    // Unique reviewers
    const uniqueReviewerIds = new Set(votes?.map(v => v.reviewer_id).filter(Boolean))

    // TODO: Add suggestion tracking when we have those events
    const suggestionsShown = 0
    const suggestionsAccepted = 0

    await upsertWorkspaceDailyMetrics({
      workspace_id: workspaceId,
      metric_date: dateStr,
      total_reviews: totalReviews,
      yes_votes: yesVotes,
      no_votes: noVotes,
      acceptance_rate: totalReviews > 0
        ? Number(((yesVotes / totalReviews) * 100).toFixed(2))
        : null,
      title_reviews: fieldCounts.TITLE.reviews,
      title_yes_votes: fieldCounts.TITLE.yes,
      description_reviews: fieldCounts.DESCRIPTION.reviews,
      description_yes_votes: fieldCounts.DESCRIPTION.yes,
      acceptance_criteria_reviews: fieldCounts.ACCEPTANCE_CRITERIA.reviews,
      acceptance_criteria_yes_votes: fieldCounts.ACCEPTANCE_CRITERIA.yes,
      unique_reviewers: uniqueReviewerIds.size,
      suggestions_shown: suggestionsShown,
      suggestions_accepted: suggestionsAccepted,
    })
  }

  /**
   * Aggregate user-level metrics for a date
   */
  private async aggregateUserMetrics(
    workspaceId: string,
    dateStr: string
  ): Promise<void> {
    const supabase = createSupabaseAdminClient()

    // Get all votes for this workspace on this date, grouped by user
    const startOfDay = `${dateStr}T00:00:00.000Z`
    const endOfDay = `${dateStr}T23:59:59.999Z`

    const { data: votes, error: votesError } = await supabase
      .from('votes')
      .select('reviewer_id, resolution')
      .eq('workspace_id', workspaceId)
      .gte('created_at', startOfDay)
      .lte('created_at', endOfDay)

    if (votesError) {
      throw new Error(`Failed to fetch votes for users: ${votesError.message}`)
    }

    // Group by user
    const userStats = new Map<string, { reviews: number; yes: number; no: number }>()

    for (const vote of votes ?? []) {
      if (!vote.reviewer_id) continue

      const userId = vote.reviewer_id
      const existing = userStats.get(userId) ?? { reviews: 0, yes: 0, no: 0 }

      existing.reviews++
      if (vote.resolution === 'YES') {
        existing.yes++
      } else {
        existing.no++
      }

      userStats.set(userId, existing)
    }

    // Upsert metrics for each user
    for (const [userId, stats] of userStats) {
      await upsertUserDailyMetrics({
        workspace_id: workspaceId,
        user_id: userId,
        metric_date: dateStr,
        reviews_completed: stats.reviews,
        yes_votes: stats.yes,
        no_votes: stats.no,
        current_streak: 0, // Will be updated separately
        longest_streak: 0, // Will be updated separately
      })
    }
  }

  /**
   * Update user streak after a review
   * Should be called when a vote is cast
   */
  async updateStreakAfterReview(
    workspaceId: string,
    userId: string
  ): Promise<{ streak: number; newAchievements: string[] }> {
    // Update streak
    const streak = await updateUserStreak(workspaceId, userId)

    // Check for new achievements
    const achievements = await checkAndAwardAchievements(workspaceId, userId)

    return {
      streak: streak.current_streak,
      newAchievements: achievements.map(a => a.achievement_name),
    }
  }

  /**
   * Get the date of the last aggregated metrics
   * Useful for knowing where to resume backfill
   */
  async getLastAggregatedDate(workspaceId: string): Promise<Date | null> {
    const supabase = createSupabaseAdminClient()

    const { data, error } = await supabase
      .from('workspace_daily_metrics')
      .select('metric_date')
      .eq('workspace_id', workspaceId)
      .order('metric_date', { ascending: false })
      .limit(1)
      .single()

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to get last aggregated date: ${error.message}`)
    }

    return data ? new Date(data.metric_date) : null
  }

  /**
   * Check if metrics exist for a specific date
   */
  async hasMetricsForDate(workspaceId: string, date: Date): Promise<boolean> {
    const supabase = createSupabaseAdminClient()
    const dateStr = date.toISOString().split('T')[0]

    const { count, error } = await supabase
      .from('workspace_daily_metrics')
      .select('*', { count: 'exact', head: true })
      .eq('workspace_id', workspaceId)
      .eq('metric_date', dateStr)

    if (error) {
      throw new Error(`Failed to check metrics existence: ${error.message}`)
    }

    return (count ?? 0) > 0
  }
}

// Export singleton instance
export const metricsAggregationService = new MetricsAggregationService()
