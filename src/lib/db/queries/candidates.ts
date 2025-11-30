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

// ============================================================================
// QUEUE DISTRIBUTION QUERIES (Weighted Lottery + Power of Two Choices)
// ============================================================================

/**
 * Queue selection weights for lottery scheduling
 */
const QUEUE_WEIGHTS = {
  BASE_TICKETS: 10,
  SUGGESTION_BONUS: 50,
  VOTES_MULTIPLIER: 10,
} as const

/**
 * Get K weighted random candidates for queue selection
 * Uses lottery scheduling where probability is proportional to ticket count
 *
 * Algorithm:
 * 1. Calculate tickets for each candidate based on kind and vote_count
 * 2. Use ORDER BY random() * ticket_weight DESC to do weighted random selection
 * 3. Return top K candidates for power-of-two-choices selection
 */
export async function getWeightedRandomCandidates(
  workspaceId: string,
  enabledFieldIds: string[],
  k: number = 5
): Promise<Candidate[]> {
  const supabase = await createServerSupabaseClient()

  if (enabledFieldIds.length === 0) {
    return []
  }

  // Use raw SQL for weighted random selection
  // ticket_weight = BASE_TICKETS + (is_suggestion ? SUGGESTION_BONUS : 0) + (vote_count * MULTIPLIER)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase.rpc as any)('get_weighted_random_candidates', {
    p_workspace_id: workspaceId,
    p_field_ids: enabledFieldIds,
    p_limit: k,
    p_base_tickets: QUEUE_WEIGHTS.BASE_TICKETS,
    p_suggestion_bonus: QUEUE_WEIGHTS.SUGGESTION_BONUS,
    p_votes_multiplier: QUEUE_WEIGHTS.VOTES_MULTIPLIER,
  })

  if (error) {
    // Fall back to simple random if RPC doesn't exist yet
    console.warn('Weighted random RPC failed, falling back to simple random:', error.message)
    return getSimpleRandomCandidates(workspaceId, enabledFieldIds, k)
  }

  return (data as Candidate[]) || []
}

/**
 * Fallback: Simple random selection when weighted RPC is not available
 */
async function getSimpleRandomCandidates(
  workspaceId: string,
  enabledFieldIds: string[],
  k: number
): Promise<Candidate[]> {
  const supabase = await createServerSupabaseClient()

  // Get more candidates than needed, then take random K from them
  const { data, error } = await supabase
    .from('candidates')
    .select('*')
    .eq('status', 'PENDING')
    .eq('kind', 'ADO_WORK_ITEM')
    .eq('workspace_id', workspaceId)
    .in('dynamic_field_id', enabledFieldIds)
    .limit(k * 3) // Get more to randomize from

  if (error) {
    throw new Error(`Failed to get random candidates: ${error.message}`)
  }

  if (!data || data.length === 0) return []

  // Shuffle and take K
  const shuffled = data.sort(() => Math.random() - 0.5)
  return shuffled.slice(0, k)
}

/**
 * Select the candidate with the lowest view count from a list
 * Implements the "power of two choices" load balancing strategy
 */
export function selectLeastViewedCandidate(candidates: Candidate[]): Candidate | null {
  if (candidates.length === 0) return null

  return candidates.reduce((min, current) => {
    const minViews = (min as Candidate & { view_count?: number }).view_count ?? 0
    const currentViews = (current as Candidate & { view_count?: number }).view_count ?? 0
    return currentViews < minViews ? current : min
  })
}

/**
 * Increment view count for a candidate (tracks distribution)
 */
export async function incrementViewCount(candidateId: string, workspaceId: string): Promise<void> {
  const supabase = createSupabaseAdminClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase.rpc as any)('increment_candidate_view_count', {
    p_candidate_id: candidateId,
    p_workspace_id: workspaceId,
  })

  if (error) {
    // Fall back to direct update if RPC doesn't exist
    // Use raw SQL increment via Supabase's direct update
    console.warn('View count RPC failed, falling back to direct update:', error.message)
    // Note: This fallback uses a simple increment. The RPC is preferred for atomicity.
    const { data: current } = await supabase
      .from('candidates')
      .select('view_count')
      .eq('id', candidateId)
      .eq('workspace_id', workspaceId)
      .single()

    const currentCount = (current as { view_count?: number } | null)?.view_count ?? 0

    await supabase
      .from('candidates')
      .update({
        view_count: currentCount + 1,
        last_viewed_at: new Date().toISOString(),
      } as CandidateUpdate)
      .eq('id', candidateId)
      .eq('workspace_id', workspaceId)
  }
}

/**
 * Mark a candidate as excluded (removes from review queue)
 */
export async function markCandidateAsExcluded(
  candidateId: string,
  workspaceId: string,
  reason?: string
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('candidates')
    .update({
      status: 'EXCLUDED' as CandidateStatus,
      updated_at: new Date().toISOString(),
    })
    .eq('id', candidateId)
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to mark candidate as excluded: ${error.message}`)
  }

  // Log the exclusion for debugging
  if (reason) {
    console.log(`Candidate ${candidateId} excluded: ${reason}`)
  }
}

