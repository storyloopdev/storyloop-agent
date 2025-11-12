// @ts-nocheck - Supabase type inference issue with insert/update operations
import { createSupabaseServerClient, createSupabaseAdminClient } from '../supabase'
import type { Database } from '../database.types'

type Vote = Database['public']['Tables']['votes']['Row']
type VoteInsert = Database['public']['Tables']['votes']['Insert']

export type VoteResolution = 'YES' | 'NO'

/**
 * Create a new vote (organization-scoped)
 */
export async function createVote(
  data: Omit<VoteInsert, 'organization_id'>,
  organizationId: string
): Promise<Vote> {
  const supabase = await createSupabaseServerClient()

  const { data: vote, error } = await supabase
    .from('votes')
    .insert({
      ...data,
      organization_id: organizationId,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create vote: ${error.message}`)
  }

  return vote
}

/**
 * Find vote by candidate and reviewer (organization-scoped)
 */
export async function findVote(
  candidateId: string,
  reviewerId: string,
  organizationId: string
): Promise<Vote | null> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('votes')
    .select('*')
    .eq('candidate_id', candidateId)
    .eq('reviewer_id', reviewerId)
    .eq('organization_id', organizationId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find vote: ${error.message}`)
  }

  return data
}

/**
 * List votes for a candidate (organization-scoped)
 */
export async function listVotesForCandidate(
  candidateId: string,
  organizationId: string
): Promise<Vote[]> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('votes')
    .select('*')
    .eq('candidate_id', candidateId)
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to list votes: ${error.message}`)
  }

  return data
}

/**
 * List votes by a reviewer (organization-scoped)
 */
export async function listVotesByReviewer(
  reviewerId: string,
  organizationId: string,
  limit = 50
): Promise<Vote[]> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('votes')
    .select('*')
    .eq('reviewer_id', reviewerId)
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to list votes by reviewer: ${error.message}`)
  }

  return data
}

/**
 * Count votes for a candidate by resolution (organization-scoped)
 */
export async function countVotesByResolution(
  candidateId: string,
  resolution: VoteResolution,
  organizationId: string
): Promise<number> {
  const supabase = await createSupabaseServerClient()

  const { count, error } = await supabase
    .from('votes')
    .select('*', { count: 'exact', head: true })
    .eq('candidate_id', candidateId)
    .eq('resolution', resolution)
    .eq('organization_id', organizationId)

  if (error) {
    throw new Error(`Failed to count votes: ${error.message}`)
  }

  return count || 0
}

/**
 * Get vote statistics for a candidate (organization-scoped)
 */
export async function getVoteStats(
  candidateId: string,
  organizationId: string
): Promise<{
  yesCount: number
  noCount: number
  total: number
}> {
  const [yesCount, noCount] = await Promise.all([
    countVotesByResolution(candidateId, 'YES', organizationId),
    countVotesByResolution(candidateId, 'NO', organizationId),
  ])

  return {
    yesCount,
    noCount,
    total: yesCount + noCount,
  }
}

/**
 * Delete vote (organization-scoped)
 */
export async function deleteVote(id: string, organizationId: string): Promise<void> {
  const supabase = await createSupabaseServerClient()

  const { error } = await supabase
    .from('votes')
    .delete()
    .eq('id', id)
    .eq('organization_id', organizationId)

  if (error) {
    throw new Error(`Failed to delete vote: ${error.message}`)
  }
}

/**
 * Count total votes by a reviewer (organization-scoped)
 */
export async function countVotesByReviewer(
  reviewerId: string,
  organizationId: string
): Promise<number> {
  const supabase = await createSupabaseServerClient()

  const { count, error } = await supabase
    .from('votes')
    .select('*', { count: 'exact', head: true })
    .eq('reviewer_id', reviewerId)
    .eq('organization_id', organizationId)

  if (error) {
    throw new Error(`Failed to count votes by reviewer: ${error.message}`)
  }

  return count || 0
}
