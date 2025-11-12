// @ts-nocheck - Supabase type inference issue with insert/update operations
import { createSupabaseServerClient, createSupabaseAdminClient } from '../supabase'
import type { Database } from '../database.types'

type Vote = Database['public']['Tables']['votes']['Row']
type VoteInsert = Database['public']['Tables']['votes']['Insert']

export type VoteResolution = 'YES' | 'NO'

/**
 * Create a new vote
 */
export async function createVote(data: VoteInsert): Promise<Vote> {
  const supabase = await createSupabaseServerClient()

  const { data: vote, error } = await supabase
    .from('votes')
    .insert(data)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create vote: ${error.message}`)
  }

  return vote
}

/**
 * Find vote by candidate and reviewer
 */
export async function findVote(
  candidateId: string,
  reviewerId: string
): Promise<Vote | null> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('votes')
    .select('*')
    .eq('candidate_id', candidateId)
    .eq('reviewer_id', reviewerId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find vote: ${error.message}`)
  }

  return data
}

/**
 * List votes for a candidate
 */
export async function listVotesForCandidate(candidateId: string): Promise<Vote[]> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('votes')
    .select('*')
    .eq('candidate_id', candidateId)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to list votes: ${error.message}`)
  }

  return data
}

/**
 * List votes by a reviewer
 */
export async function listVotesByReviewer(
  reviewerId: string,
  limit = 50
): Promise<Vote[]> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('votes')
    .select('*')
    .eq('reviewer_id', reviewerId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to list votes by reviewer: ${error.message}`)
  }

  return data
}

/**
 * Count votes for a candidate by resolution
 */
export async function countVotesByResolution(
  candidateId: string,
  resolution: VoteResolution
): Promise<number> {
  const supabase = await createSupabaseServerClient()

  const { count, error } = await supabase
    .from('votes')
    .select('*', { count: 'exact', head: true })
    .eq('candidate_id', candidateId)
    .eq('resolution', resolution)

  if (error) {
    throw new Error(`Failed to count votes: ${error.message}`)
  }

  return count || 0
}

/**
 * Get vote statistics for a candidate
 */
export async function getVoteStats(candidateId: string): Promise<{
  yesCount: number
  noCount: number
  total: number
}> {
  const [yesCount, noCount] = await Promise.all([
    countVotesByResolution(candidateId, 'YES'),
    countVotesByResolution(candidateId, 'NO'),
  ])

  return {
    yesCount,
    noCount,
    total: yesCount + noCount,
  }
}

/**
 * Delete vote
 */
export async function deleteVote(id: string): Promise<void> {
  const supabase = await createSupabaseServerClient()

  const { error } = await supabase
    .from('votes')
    .delete()
    .eq('id', id)

  if (error) {
    throw new Error(`Failed to delete vote: ${error.message}`)
  }
}

/**
 * Count total votes by a reviewer
 */
export async function countVotesByReviewer(reviewerId: string): Promise<number> {
  const supabase = await createSupabaseServerClient()

  const { count, error } = await supabase
    .from('votes')
    .select('*', { count: 'exact', head: true })
    .eq('reviewer_id', reviewerId)

  if (error) {
    throw new Error(`Failed to count votes by reviewer: ${error.message}`)
  }

  return count || 0
}
