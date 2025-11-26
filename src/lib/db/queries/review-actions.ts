import { createServerSupabaseClient, createSupabaseAdminClient } from '@/lib/supabase/server'
import type { Database, Json } from '../database.types'
import type { SuggestionReport } from '@shared/types'

type ReviewAction = Database['public']['Tables']['review_actions']['Row']
type ReviewActionInsert = Database['public']['Tables']['review_actions']['Insert']

export type ReviewActionResolution = 'YES' | 'NO'

/**
 * Create a review action (audit trail) - workspace-scoped
 */
export async function createReviewAction(
  data: {
    candidateId: string
    reviewerId: string | null
    resolution: ReviewActionResolution
    suggestionScore?: number
    suggestionReport?: SuggestionReport | null
  },
  workspaceId: string
): Promise<ReviewAction> {
  const supabase = await createServerSupabaseClient()

  const { data: action, error } = await supabase
    .from('review_actions')
    .insert({
      candidate_id: data.candidateId,
      reviewer_id: data.reviewerId,
      resolution: data.resolution,
      suggestion_score: data.suggestionScore,
      suggestion_report: data.suggestionReport as unknown as Json,
      workspace_id: workspaceId,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create review action: ${error.message}`)
  }

  return action
}

/**
 * List review actions for a candidate (workspace-scoped)
 */
export async function listReviewActionsForCandidate(
  candidateId: string,
  workspaceId: string
): Promise<ReviewAction[]> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('review_actions')
    .select('*')
    .eq('candidate_id', candidateId)
    .eq('workspace_id', workspaceId)
    .order('recorded_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to list review actions: ${error.message}`)
  }

  return data
}

/**
 * List review actions by a reviewer (workspace-scoped)
 */
export async function listReviewActionsByReviewer(
  reviewerId: string,
  workspaceId: string,
  limit = 50
): Promise<ReviewAction[]> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('review_actions')
    .select('*')
    .eq('reviewer_id', reviewerId)
    .eq('workspace_id', workspaceId)
    .order('recorded_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to list review actions by reviewer: ${error.message}`)
  }

  return data
}

/**
 * Get recent review actions (workspace-scoped)
 */
export async function getRecentReviewActions(workspaceId: string, limit = 100): Promise<ReviewAction[]> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('review_actions')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('recorded_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to get recent review actions: ${error.message}`)
  }

  return data
}

/**
 * Count review actions by resolution (workspace-scoped)
 */
export async function countReviewActionsByResolution(
  resolution: ReviewActionResolution,
  workspaceId: string
): Promise<number> {
  const supabase = await createServerSupabaseClient()

  const { count, error } = await supabase
    .from('review_actions')
    .select('*', { count: 'exact', head: true })
    .eq('resolution', resolution)
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to count review actions: ${error.message}`)
  }

  return count || 0
}

/**
 * Get review action statistics (workspace-scoped)
 */
export async function getReviewActionStats(workspaceId: string): Promise<{
  yesCount: number
  noCount: number
  total: number
  averageSuggestionScore: number | null
}> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('review_actions')
    .select('resolution, suggestion_score')
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to get review action stats: ${error.message}`)
  }

  const yesCount = data.filter((a) => a.resolution === 'YES').length
  const noCount = data.filter((a) => a.resolution === 'NO').length
  const scores = data.filter((a) => a.suggestion_score !== null).map((a) => a.suggestion_score!)
  const averageSuggestionScore = scores.length > 0
    ? scores.reduce((sum, score) => sum + score, 0) / scores.length
    : null

  return {
    yesCount,
    noCount,
    total: data.length,
    averageSuggestionScore,
  }
}
