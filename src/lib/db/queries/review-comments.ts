import { createServerSupabaseClient, createSupabaseAdminClient } from '@/lib/supabase/server'

// NOTE: The review_comments table types will be available after:
// 1. Running the migration: supabase db push
// 2. Regenerating types: npm run db:generate-types
// Until then, we use explicit type definitions and cast to 'any' for Supabase queries.
// TODO: Remove 'as any' casts after regenerating database types
export interface ReviewComment {
  id: string
  workspace_id: string
  candidate_id: string
  content: string
  dynamic_field_id: string | null
  author_id: string
  vote_id: string | null
  created_at: string
}

export interface ReviewCommentInsert {
  candidate_id: string
  content: string
  dynamic_field_id?: string | null
  author_id: string
  vote_id?: string | null
}

/**
 * Create a new comment (workspace-scoped)
 */
export async function createComment(
  data: ReviewCommentInsert,
  workspaceId: string
): Promise<ReviewComment> {
  const supabase = await createServerSupabaseClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: comment, error } = await (supabase as any)
    .from('review_comments')
    .insert({
      ...data,
      workspace_id: workspaceId,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create comment: ${error.message}`)
  }

  return comment as ReviewComment
}

/**
 * Find comment by ID (workspace-scoped)
 */
export async function findCommentById(
  id: string,
  workspaceId: string
): Promise<ReviewComment | null> {
  const supabase = await createServerSupabaseClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from('review_comments')
    .select('*')
    .eq('id', id)
    .eq('workspace_id', workspaceId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find comment: ${error.message}`)
  }

  return data as ReviewComment
}

/**
 * List comments for a candidate (workspace-scoped)
 * Returns newest first
 */
export async function listCommentsForCandidate(
  candidateId: string,
  workspaceId: string,
  limit = 50
): Promise<ReviewComment[]> {
  const supabase = await createServerSupabaseClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from('review_comments')
    .select('*')
    .eq('candidate_id', candidateId)
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to list comments: ${error.message}`)
  }

  return (data || []) as ReviewComment[]
}

/**
 * Count comments for a candidate (workspace-scoped)
 */
export async function countCommentsForCandidate(
  candidateId: string,
  workspaceId: string
): Promise<number> {
  const supabase = await createServerSupabaseClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { count, error } = await (supabase as any)
    .from('review_comments')
    .select('*', { count: 'exact', head: true })
    .eq('candidate_id', candidateId)
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to count comments: ${error.message}`)
  }

  return count || 0
}

/**
 * Delete a comment (author-only enforced by RLS)
 */
export async function deleteComment(
  commentId: string,
  workspaceId: string
): Promise<void> {
  const supabase = await createServerSupabaseClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any)
    .from('review_comments')
    .delete()
    .eq('id', commentId)
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to delete comment: ${error.message}`)
  }
}

// ============================================================================
// AI Comment Selection
// ============================================================================

interface CommentForSelection {
  content: string
  dynamic_field_id: string | null
  created_at: string
}

interface SelectionOptions {
  currentFieldId: string | null
  maxCharacters: number
  maxComments: number
}

/**
 * Get comments for AI suggestion generation.
 * Uses a smart selection algorithm considering recency and field relevance.
 */
export async function getCommentsForAI(
  candidateId: string,
  workspaceId: string,
  options: {
    currentFieldId?: string | null
    maxCharacters?: number
    maxComments?: number
  } = {}
): Promise<{ content: string; fieldId: string | null; createdAt: string }[]> {
  const {
    currentFieldId = null,
    maxCharacters = 800, // ~200 tokens budget for comments
    maxComments = 10,
  } = options

  const supabase = createSupabaseAdminClient()

  // Fetch recent comments for this candidate
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: allComments, error } = await (supabase as any)
    .from('review_comments')
    .select('content, dynamic_field_id, created_at')
    .eq('candidate_id', candidateId)
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })
    .limit(maxComments * 2) // Fetch more to allow for filtering

  if (error) {
    console.error(`Failed to fetch comments for AI: ${error.message}`)
    return []
  }

  if (!allComments || allComments.length === 0) {
    return []
  }

  // Apply selection algorithm
  return selectCommentsForAI(allComments as CommentForSelection[], {
    currentFieldId,
    maxCharacters,
    maxComments,
  })
}

/**
 * Smart comment selection algorithm for AI prompts.
 *
 * Selection criteria (configurable weights):
 * 1. Field relevance: Comments about the same field get priority
 * 2. Recency: Newer comments weighted higher
 * 3. Character budget: Stay within token limits
 *
 * Algorithm:
 * - Score each comment based on field match + recency
 * - Sort by score descending
 * - Take top N comments that fit within character budget
 */
export function selectCommentsForAI(
  comments: CommentForSelection[],
  options: SelectionOptions
): { content: string; fieldId: string | null; createdAt: string }[] {
  const { currentFieldId, maxCharacters, maxComments } = options

  if (comments.length === 0) {
    return []
  }

  // Score each comment
  const now = Date.now()
  const scoredComments = comments.map((comment) => {
    // Recency score: exponential decay over 7 days
    const ageMs = now - new Date(comment.created_at).getTime()
    const ageDays = ageMs / (1000 * 60 * 60 * 24)
    const recencyScore = Math.exp(-ageDays / 7) // Half-life of ~5 days

    // Field relevance score
    const fieldScore = getFieldRelevanceScore(comment.dynamic_field_id, currentFieldId)

    // Combined score (weights can be tuned)
    const RECENCY_WEIGHT = 0.4
    const FIELD_WEIGHT = 0.6
    const totalScore = recencyScore * RECENCY_WEIGHT + fieldScore * FIELD_WEIGHT

    return {
      ...comment,
      score: totalScore,
    }
  })

  // Sort by score descending
  scoredComments.sort((a, b) => b.score - a.score)

  // Select top comments within character budget
  const selected: { content: string; fieldId: string | null; createdAt: string }[] = []
  let totalChars = 0

  for (const comment of scoredComments) {
    if (selected.length >= maxComments) break
    if (totalChars + comment.content.length > maxCharacters) continue

    selected.push({
      content: comment.content,
      fieldId: comment.dynamic_field_id,
      createdAt: comment.created_at,
    })
    totalChars += comment.content.length
  }

  return selected
}

/**
 * Calculate field relevance score.
 * - Same field: 1.0
 * - No field specified in comment: 0.5 (general feedback)
 * - Different field: 0.2 (still may be relevant context)
 */
function getFieldRelevanceScore(
  commentFieldId: string | null,
  currentFieldId: string | null
): number {
  if (!currentFieldId) {
    // No current field context, all comments equally relevant
    return 0.5
  }

  if (!commentFieldId) {
    // General comment (no field specified)
    return 0.5
  }

  if (commentFieldId === currentFieldId) {
    // Same field - highest relevance
    return 1.0
  }

  // Different field - lower relevance but still included
  return 0.2
}
