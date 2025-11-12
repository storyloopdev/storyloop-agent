// @ts-nocheck - Supabase type inference issue with insert/update operations
import { createSupabaseServerClient, createSupabaseAdminClient } from '../supabase'
import type { Database } from '../database.types'

type ReviewAction = Database['public']['Tables']['review_actions']['Row']
type ReviewActionInsert = Database['public']['Tables']['review_actions']['Insert']

export type ReviewActionResolution = 'YES' | 'NO'

/**
 * Create a review action (audit trail) - organization-scoped
 */
export async function createReviewAction(
  data: {
    candidateId: string
    reviewerId: string | null
    resolution: ReviewActionResolution
    clarityScore?: number
    clarityReport?: any
  },
  organizationId: string
): Promise<ReviewAction> {
  const supabase = await createSupabaseServerClient()

  const { data: action, error } = await supabase
    .from('review_actions')
    .insert({
      candidate_id: data.candidateId,
      reviewer_id: data.reviewerId,
      resolution: data.resolution,
      clarity_score: data.clarityScore,
      clarity_report: data.clarityReport,
      organization_id: organizationId,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create review action: ${error.message}`)
  }

  return action
}

/**
 * List review actions for a candidate (organization-scoped)
 */
export async function listReviewActionsForCandidate(
  candidateId: string,
  organizationId: string
): Promise<ReviewAction[]> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('review_actions')
    .select('*')
    .eq('candidate_id', candidateId)
    .eq('organization_id', organizationId)
    .order('recorded_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to list review actions: ${error.message}`)
  }

  return data
}

/**
 * List review actions by a reviewer (organization-scoped)
 */
export async function listReviewActionsByReviewer(
  reviewerId: string,
  organizationId: string,
  limit = 50
): Promise<ReviewAction[]> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('review_actions')
    .select('*')
    .eq('reviewer_id', reviewerId)
    .eq('organization_id', organizationId)
    .order('recorded_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to list review actions by reviewer: ${error.message}`)
  }

  return data
}

/**
 * Get recent review actions (organization-scoped)
 */
export async function getRecentReviewActions(organizationId: string, limit = 100): Promise<ReviewAction[]> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('review_actions')
    .select('*')
    .eq('organization_id', organizationId)
    .order('recorded_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to get recent review actions: ${error.message}`)
  }

  return data
}

/**
 * Count review actions by resolution (organization-scoped)
 */
export async function countReviewActionsByResolution(
  resolution: ReviewActionResolution,
  organizationId: string
): Promise<number> {
  const supabase = await createSupabaseServerClient()

  const { count, error } = await supabase
    .from('review_actions')
    .select('*', { count: 'exact', head: true })
    .eq('resolution', resolution)
    .eq('organization_id', organizationId)

  if (error) {
    throw new Error(`Failed to count review actions: ${error.message}`)
  }

  return count || 0
}

/**
 * Get review action statistics (organization-scoped)
 */
export async function getReviewActionStats(organizationId: string): Promise<{
  yesCount: number
  noCount: number
  total: number
  averageClarityScore: number | null
}> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('review_actions')
    .select('resolution, clarity_score')
    .eq('organization_id', organizationId)

  if (error) {
    throw new Error(`Failed to get review action stats: ${error.message}`)
  }

  const yesCount = data.filter((a) => a.resolution === 'YES').length
  const noCount = data.filter((a) => a.resolution === 'NO').length
  const scores = data.filter((a) => a.clarity_score !== null).map((a) => a.clarity_score!)
  const averageClarityScore = scores.length > 0
    ? scores.reduce((sum, score) => sum + score, 0) / scores.length
    : null

  return {
    yesCount,
    noCount,
    total: data.length,
    averageClarityScore,
  }
}
