import { createSupabaseServerClient, createSupabaseAdminClient } from '@/lib/supabase/server'
import type { Database } from '../database.types'

type Vote = Database['public']['Tables']['votes']['Row']
type VoteInsert = Database['public']['Tables']['votes']['Insert']

export type VoteResolution = 'YES' | 'NO'

/**
 * Create a new vote (workspace-scoped)
 */
export async function createVote(
  data: Omit<VoteInsert, 'workspace_id'>,
  workspaceId: string
): Promise<Vote> {
  const supabase = await createSupabaseServerClient()

  const { data: vote, error } = await supabase
    .from('votes')
    .insert({
      ...data,
      workspace_id: workspaceId,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create vote: ${error.message}`)
  }

  return vote
}

/**
 * Find vote by candidate and reviewer (workspace-scoped)
 */
export async function findVote(
  candidateId: string,
  reviewerId: string,
  workspaceId: string
): Promise<Vote | null> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('votes')
    .select('*')
    .eq('candidate_id', candidateId)
    .eq('reviewer_id', reviewerId)
    .eq('workspace_id', workspaceId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find vote: ${error.message}`)
  }

  return data
}

/**
 * List votes for a candidate (workspace-scoped)
 */
export async function listVotesForCandidate(
  candidateId: string,
  workspaceId: string
): Promise<Vote[]> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('votes')
    .select('*')
    .eq('candidate_id', candidateId)
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to list votes: ${error.message}`)
  }

  return data
}

/**
 * List votes by a reviewer (workspace-scoped)
 */
export async function listVotesByReviewer(
  reviewerId: string,
  workspaceId: string,
  limit = 50
): Promise<Vote[]> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('votes')
    .select('*')
    .eq('reviewer_id', reviewerId)
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to list votes by reviewer: ${error.message}`)
  }

  return data
}

/**
 * Count votes for a candidate by resolution (workspace-scoped)
 */
export async function countVotesByResolution(
  candidateId: string,
  resolution: VoteResolution,
  workspaceId: string
): Promise<number> {
  const supabase = await createSupabaseServerClient()

  const { count, error } = await supabase
    .from('votes')
    .select('*', { count: 'exact', head: true })
    .eq('candidate_id', candidateId)
    .eq('resolution', resolution)
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to count votes: ${error.message}`)
  }

  return count || 0
}

/**
 * Get vote statistics for a candidate (workspace-scoped)
 */
export async function getVoteStats(
  candidateId: string,
  workspaceId: string
): Promise<{
  yesCount: number
  noCount: number
  total: number
}> {
  const [yesCount, noCount] = await Promise.all([
    countVotesByResolution(candidateId, 'YES', workspaceId),
    countVotesByResolution(candidateId, 'NO', workspaceId),
  ])

  return {
    yesCount,
    noCount,
    total: yesCount + noCount,
  }
}

/**
 * Delete vote (workspace-scoped)
 */
export async function deleteVote(id: string, workspaceId: string): Promise<void> {
  const supabase = await createSupabaseServerClient()

  const { error } = await supabase
    .from('votes')
    .delete()
    .eq('id', id)
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to delete vote: ${error.message}`)
  }
}

/**
 * Count total votes by a reviewer (workspace-scoped)
 */
export async function countVotesByReviewer(
  reviewerId: string,
  workspaceId: string
): Promise<number> {
  const supabase = await createSupabaseServerClient()

  const { count, error } = await supabase
    .from('votes')
    .select('*', { count: 'exact', head: true })
    .eq('reviewer_id', reviewerId)
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to count votes by reviewer: ${error.message}`)
  }

  return count || 0
}
