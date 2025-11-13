// @ts-nocheck - Supabase type inference issue with insert/update operations
import { createSupabaseServerClient, createSupabaseAdminClient } from '../supabase'
import type { Database } from '../database.types'

type Candidate = Database['public']['Tables']['candidates']['Row']
type CandidateInsert = Database['public']['Tables']['candidates']['Insert']
type CandidateUpdate = Database['public']['Tables']['candidates']['Update']

export type CandidateStatus = 'PENDING' | 'ACCEPTED' | 'NEEDS_REVISION'
export type FieldType = 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA'

/**
 * Find candidate by ID (organization-scoped)
 */
export async function findCandidateById(
  id: string,
  organizationId: string
): Promise<Candidate | null> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('id', id)
    .eq('organization_id', organizationId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find candidate: ${error.message}`)
  }

  return data
}

/**
 * Find candidate by ADO work item ID (organization-scoped)
 */
export async function findCandidateByAdoId(
  adoWorkItemId: string | number,
  organizationId: string
): Promise<Candidate | null> {
  const supabase = createSupabaseAdminClient()

  const adoIdString = typeof adoWorkItemId === 'number' ? String(adoWorkItemId) : adoWorkItemId

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('ado_work_item_id', adoIdString)
    .eq('organization_id', organizationId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find candidate by ADO ID: ${error.message}`)
  }

  return data
}

/**
 * Create a new candidate (organization-scoped)
 */
export async function createCandidate(
  data: Omit<CandidateInsert, 'organization_id'>,
  organizationId: string
): Promise<Candidate> {
  const supabase = createSupabaseAdminClient()

  const { data: candidate, error } = await supabase
    .from('candidates')
    .insert({
      ...data,
      organization_id: organizationId,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create candidate: ${error.message}`)
  }

  return candidate
}

/**
 * Update candidate (organization-scoped)
 */
export async function updateCandidate(
  id: string,
  data: CandidateUpdate,
  organizationId: string
): Promise<Candidate> {
  const supabase = createSupabaseAdminClient()

  const { data: candidate, error } = await supabase
    .from('candidates')
    .update({
      ...data,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('organization_id', organizationId)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update candidate: ${error.message}`)
  }

  return candidate
}

/**
 * Upsert candidate by ADO work item ID (organization-scoped)
 */
export async function upsertCandidateByAdoId(
  data: Omit<CandidateInsert, 'organization_id'> & { ado_work_item_id: number },
  organizationId: string
): Promise<Candidate> {
  const supabase = createSupabaseAdminClient()

  const { data: candidate, error } = await supabase
    .from('candidates')
    .upsert(
      {
        ...data,
        organization_id: organizationId,
      },
      {
        onConflict: 'ado_work_item_id,organization_id',
      }
    )
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to upsert candidate: ${error.message}`)
  }

  return candidate
}

/**
 * Get next pending candidate for review (organization-scoped via RLS)
 */
export async function getNextPendingCandidate(organizationId: string): Promise<Candidate | null> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('status', 'PENDING')
    .eq('kind', 'ADO_WORK_ITEM')
    .eq('organization_id', organizationId)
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
 * List candidates by status (organization-scoped via RLS)
 */
export async function listCandidatesByStatus(
  status: CandidateStatus,
  organizationId: string,
  limit = 50
): Promise<Candidate[]> {
  const supabase = await createSupabaseServerClient()

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('status', status)
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to list candidates: ${error.message}`)
  }

  return data
}

/**
 * List candidates with low clarity scores (for suggestion jobs, organization-scoped)
 */
export async function listLowClarityCandidates(
  organizationId: string,
  threshold = 0.7,
  limit = 10
): Promise<Candidate[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('status', 'NEEDS_REVISION')
    .eq('organization_id', organizationId)
    .lt('clarity_score', threshold)
    .eq('kind', 'ADO_WORK_ITEM')
    .order('clarity_score', { ascending: true })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to list low clarity candidates: ${error.message}`)
  }

  return data
}

/**
 * Count candidates by status (organization-scoped via RLS)
 */
export async function countCandidatesByStatus(
  status: CandidateStatus,
  organizationId: string
): Promise<number> {
  const supabase = await createSupabaseServerClient()

  const { count, error } = await supabase
    .from('candidates')
    .select('*', { count: 'exact', head: true })
    .eq('status', status)
    .eq('organization_id', organizationId)

  if (error) {
    throw new Error(`Failed to count candidates: ${error.message}`)
  }

  return count || 0
}

/**
 * Delete candidate (organization-scoped)
 */
export async function deleteCandidate(id: string, organizationId: string): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('candidates')
    .delete()
    .eq('id', id)
    .eq('organization_id', organizationId)

  if (error) {
    throw new Error(`Failed to delete candidate: ${error.message}`)
  }
}

/**
 * Bulk insert candidates (organization-scoped)
 */
export async function bulkInsertCandidates(
  candidates: Omit<CandidateInsert, 'organization_id'>[],
  organizationId: string
): Promise<Candidate[]> {
  const supabase = createSupabaseAdminClient()

  const candidatesWithOrg = candidates.map((c) => ({
    ...c,
    organization_id: organizationId,
  }))

  const { data, error } = await supabase.from('candidates').insert(candidatesWithOrg).select()

  if (error) {
    throw new Error(`Failed to bulk insert candidates: ${error.message}`)
  }

  return data
}
