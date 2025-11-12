import { createSupabaseServerClient, createSupabaseAdminClient } from '../supabase'
import type { Database } from '../database.types'

type Candidate = Database['public']['Tables']['candidates']['Row']
type CandidateInsert = Database['public']['Tables']['candidates']['Insert']
type CandidateUpdate = Database['public']['Tables']['candidates']['Update']

export type CandidateStatus = 'PENDING' | 'ACCEPTED' | 'NEEDS_REVISION'
export type FieldType = 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA'

/**
 * Find candidate by ID
 */
export async function findCandidateById(id: string): Promise<Candidate | null> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find candidate: ${error.message}`)
  }

  return data
}

/**
 * Find candidate by ADO work item ID
 */
export async function findCandidateByAdoId(adoWorkItemId: string | number): Promise<Candidate | null> {
  const supabase = createSupabaseAdminClient()

  const adoIdString = typeof adoWorkItemId === 'number' ? String(adoWorkItemId) : adoWorkItemId

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('ado_work_item_id', adoIdString)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find candidate by ADO ID: ${error.message}`)
  }

  return data
}

/**
 * Create a new candidate
 */
export async function createCandidate(data: CandidateInsert): Promise<Candidate> {
  const supabase = createSupabaseAdminClient()

  const { data: candidate, error } = await supabase
    .from('candidates')
    .insert(data)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create candidate: ${error.message}`)
  }

  return candidate
}

/**
 * Update candidate
 */
export async function updateCandidate(
  id: string,
  data: CandidateUpdate
): Promise<Candidate> {
  const supabase = createSupabaseAdminClient()

  const { data: candidate, error } = await supabase
    .from('candidates')
    .update({
      ...data,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update candidate: ${error.message}`)
  }

  return candidate
}

/**
 * Upsert candidate by ADO work item ID
 */
export async function upsertCandidateByAdoId(
  data: CandidateInsert & { ado_work_item_id: number }
): Promise<Candidate> {
  const supabase = createSupabaseAdminClient()

  const { data: candidate, error } = await supabase
    .from('candidates')
    .upsert(data, {
      onConflict: 'ado_work_item_id',
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to upsert candidate: ${error.message}`)
  }

  return candidate
}

/**
 * Get next pending candidate for review
 */
export async function getNextPendingCandidate(): Promise<Candidate | null> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('status', 'PENDING')
    .eq('is_suggestion', false)
    .order('created_at', { ascending: true })
    .limit(1)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // No pending candidates
    throw new Error(`Failed to get next candidate: ${error.message}`)
  }

  return data
}

/**
 * List candidates by status
 */
export async function listCandidatesByStatus(
  status: CandidateStatus,
  limit = 50
): Promise<Candidate[]> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('status', status)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to list candidates: ${error.message}`)
  }

  return data
}

/**
 * List candidates with low clarity scores (for suggestion jobs)
 */
export async function listLowClarityCandidates(
  threshold = 0.7,
  limit = 10
): Promise<Candidate[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('status', 'NEEDS_REVISION')
    .lt('clarity_score', threshold)
    .is('is_suggestion', false)
    .order('clarity_score', { ascending: true })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to list low clarity candidates: ${error.message}`)
  }

  return data
}

/**
 * Count candidates by status
 */
export async function countCandidatesByStatus(status: CandidateStatus): Promise<number> {
  const supabase = await createSupabaseServerClient()

  const { count, error } = await supabase
    .from('candidates')
    .select('*', { count: 'exact', head: true })
    .eq('status', status)

  if (error) {
    throw new Error(`Failed to count candidates: ${error.message}`)
  }

  return count || 0
}

/**
 * Delete candidate
 */
export async function deleteCandidate(id: string): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('candidates')
    .delete()
    .eq('id', id)

  if (error) {
    throw new Error(`Failed to delete candidate: ${error.message}`)
  }
}

/**
 * Bulk insert candidates
 */
export async function bulkInsertCandidates(candidates: CandidateInsert[]): Promise<Candidate[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('candidates')
    .insert(candidates)
    .select()

  if (error) {
    throw new Error(`Failed to bulk insert candidates: ${error.message}`)
  }

  return data
}
