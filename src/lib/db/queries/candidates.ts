import { createServerSupabaseClient, createSupabaseAdminClient } from '@/lib/supabase/server'
import type { Database } from '../database.types'

type Candidate = Database['public']['Tables']['candidates']['Row']
type CandidateInsert = Database['public']['Tables']['candidates']['Insert']
type CandidateUpdate = Database['public']['Tables']['candidates']['Update']

export type CandidateStatus = 'PENDING' | 'ACCEPTED' | 'NEEDS_REVISION' | 'EXCLUDED'
export type FieldType = 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA'

/**
 * Find candidate by ID (workspace-scoped)
 */
export async function findCandidateById(
  id: string,
  workspaceId: string
): Promise<Candidate | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('id', id)
    .eq('workspace_id', workspaceId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find candidate: ${error.message}`)
  }

  return data
}

/**
 * Find candidate by ADO work item ID (workspace-scoped)
 */
export async function findCandidateByAdoId(
  adoWorkItemId: string | number,
  workspaceId: string
): Promise<Candidate | null> {
  const supabase = createSupabaseAdminClient()

  const adoIdString = typeof adoWorkItemId === 'number' ? String(adoWorkItemId) : adoWorkItemId

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('ado_work_item_id', adoIdString)
    .eq('workspace_id', workspaceId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find candidate by ADO ID: ${error.message}`)
  }

  return data
}

/**
 * Find candidate by ADO work item ID and field type (workspace-scoped)
 * Used for metadata-only sync where we create one candidate per field
 */
export async function findCandidateByAdoIdAndField(
  adoWorkItemId: string | number,
  field: FieldType,
  workspaceId: string
): Promise<Candidate | null> {
  const supabase = createSupabaseAdminClient()

  const adoIdString = typeof adoWorkItemId === 'number' ? String(adoWorkItemId) : adoWorkItemId

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('ado_work_item_id', adoIdString)
    .eq('field', field)
    .eq('workspace_id', workspaceId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find candidate by ADO ID and field: ${error.message}`)
  }

  return data
}

/**
 * Create a new candidate (workspace-scoped)
 */
export async function createCandidate(
  data: Omit<CandidateInsert, 'workspace_id'>,
  workspaceId: string
): Promise<Candidate> {
  const supabase = createSupabaseAdminClient()

  const { data: candidate, error } = await supabase
    .from('candidates')
    .insert({
      ...data,
      workspace_id: workspaceId,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create candidate: ${error.message}`)
  }

  return candidate
}

/**
 * Update candidate (workspace-scoped)
 */
export async function updateCandidate(
  id: string,
  data: CandidateUpdate,
  workspaceId: string
): Promise<Candidate> {
  const supabase = createSupabaseAdminClient()

  const { data: candidate, error } = await supabase
    .from('candidates')
    .update({
      ...data,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('workspace_id', workspaceId)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update candidate: ${error.message}`)
  }

  return candidate
}

/**
 * Upsert candidate by ADO work item ID (workspace-scoped)
 */
export async function upsertCandidateByAdoId(
  data: Omit<CandidateInsert, 'workspace_id'> & { ado_work_item_id: number },
  workspaceId: string
): Promise<Candidate> {
  const supabase = createSupabaseAdminClient()

  const { data: candidate, error } = await supabase
    .from('candidates')
    .upsert(
      {
        ...data,
        workspace_id: workspaceId,
      },
      {
        onConflict: 'ado_work_item_id,workspace_id',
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
 * Get next pending candidate for review (workspace-scoped via RLS)
 */
export async function getNextPendingCandidate(workspaceId: string): Promise<Candidate | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('status', 'PENDING')
    .eq('kind', 'ADO_WORK_ITEM')
    .eq('workspace_id', workspaceId)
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
 * List candidates by status (workspace-scoped via RLS)
 */
export async function listCandidatesByStatus(
  status: CandidateStatus,
  workspaceId: string,
  limit = 50
): Promise<Candidate[]> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('status', status)
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to list candidates: ${error.message}`)
  }

  return data
}

/**
 * List candidates with low suggestion scores (for suggestion jobs, workspace-scoped)
 */
export async function listLowSuggestionScoreCandidates(
  workspaceId: string,
  threshold = 0.7,
  limit = 10
): Promise<Candidate[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('status', 'NEEDS_REVISION')
    .eq('workspace_id', workspaceId)
    .lt('suggestion_score', threshold)
    .eq('kind', 'ADO_WORK_ITEM')
    .order('suggestion_score', { ascending: true })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to list low suggestion score candidates: ${error.message}`)
  }

  return data
}

/**
 * Count candidates by status (workspace-scoped via RLS)
 */
export async function countCandidatesByStatus(
  status: CandidateStatus,
  workspaceId: string
): Promise<number> {
  const supabase = await createServerSupabaseClient()

  const { count, error } = await supabase
    .from('candidates')
    .select('*', { count: 'exact', head: true })
    .eq('status', status)
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to count candidates: ${error.message}`)
  }

  return count || 0
}

/**
 * Delete candidate (workspace-scoped)
 */
export async function deleteCandidate(id: string, workspaceId: string): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('candidates')
    .delete()
    .eq('id', id)
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to delete candidate: ${error.message}`)
  }
}

/**
 * Bulk insert candidates (workspace-scoped)
 */
export async function bulkInsertCandidates(
  candidates: Omit<CandidateInsert, 'workspace_id'>[],
  workspaceId: string
): Promise<Candidate[]> {
  const supabase = createSupabaseAdminClient()

  const candidatesWithOrg = candidates.map((c) => ({
    ...c,
    workspace_id: workspaceId,
  }))

  const { data, error } = await supabase.from('candidates').insert(candidatesWithOrg).select()

  if (error) {
    throw new Error(`Failed to bulk insert candidates: ${error.message}`)
  }

  return data
}

// ============================================================================
// DYNAMIC FIELD QUERIES
// ============================================================================

/**
 * Find candidate by slug (workspace-scoped)
 */
export async function findCandidateBySlug(
  slug: string,
  workspaceId: string
): Promise<Candidate | null> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('slug', slug)
    .eq('workspace_id', workspaceId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find candidate by slug: ${error.message}`)
  }

  return data
}

/**
 * Find candidate by ADO work item ID and dynamic field ID (workspace-scoped)
 * Used for dynamic field sync where we create one candidate per configured field
 */
export async function findCandidateByAdoIdAndDynamicField(
  adoWorkItemId: string | number,
  dynamicFieldId: string,
  workspaceId: string
): Promise<Candidate | null> {
  const supabase = createSupabaseAdminClient()

  const adoIdString = typeof adoWorkItemId === 'number' ? String(adoWorkItemId) : adoWorkItemId

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('ado_work_item_id', adoIdString)
    .eq('dynamic_field_id', dynamicFieldId)
    .eq('workspace_id', workspaceId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find candidate by ADO ID and dynamic field: ${error.message}`)
  }

  return data
}

/**
 * Get next pending candidate for review, filtered by enabled dynamic fields
 * This is used when review fields are configured
 */
export async function getNextPendingCandidateWithFieldFilter(
  workspaceId: string,
  enabledFieldIds: string[]
): Promise<Candidate | null> {
  const supabase = await createServerSupabaseClient()

  if (enabledFieldIds.length === 0) {
    return null
  }

  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('status', 'PENDING')
    .eq('kind', 'ADO_WORK_ITEM')
    .eq('workspace_id', workspaceId)
    .in('dynamic_field_id', enabledFieldIds)
    .order('created_at', { ascending: true })
    .limit(1)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // No pending candidates
    throw new Error(`Failed to get next candidate with field filter: ${error.message}`)
  }

  return data
}

/**
 * Get next pending candidate for review, filtered by enabled dynamic fields
 * and excluding specific candidate IDs (used by exclusion filtering)
 */
export async function getNextPendingCandidateWithFieldFilterExcluding(
  workspaceId: string,
  enabledFieldIds: string[],
  excludeIds: string[]
): Promise<Candidate | null> {
  const supabase = await createServerSupabaseClient()

  if (enabledFieldIds.length === 0) {
    return null
  }

  let query = supabase
    .from('candidates')
    .select('*')
    .eq('status', 'PENDING')
    .eq('kind', 'ADO_WORK_ITEM')
    .eq('workspace_id', workspaceId)
    .in('dynamic_field_id', enabledFieldIds)

  // Exclude specific IDs if provided
  if (excludeIds.length > 0) {
    // Supabase doesn't have a direct "not in" for arrays, so we use .not with .in
    query = query.not('id', 'in', `(${excludeIds.join(',')})`)
  }

  const { data, error } = await query
    .order('created_at', { ascending: true })
    .limit(1)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // No pending candidates
    throw new Error(`Failed to get next candidate with field filter (excluding): ${error.message}`)
  }

  return data
}

/**
 * Count pending candidates by dynamic field (workspace-scoped)
 */
export async function countPendingCandidatesByField(
  workspaceId: string,
  enabledFieldIds: string[]
): Promise<number> {
  const supabase = await createServerSupabaseClient()

  if (enabledFieldIds.length === 0) {
    return 0
  }

  const { count, error } = await supabase
    .from('candidates')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'PENDING')
    .eq('kind', 'ADO_WORK_ITEM')
    .eq('workspace_id', workspaceId)
    .in('dynamic_field_id', enabledFieldIds)

  if (error) {
    throw new Error(`Failed to count candidates by field: ${error.message}`)
  }

  return count || 0
}

