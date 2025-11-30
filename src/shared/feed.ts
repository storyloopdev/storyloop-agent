import type { Database } from '@/lib/db/database.types'
import {
  findCandidateById,
  getWeightedRandomCandidates,
  selectLeastViewedCandidate,
  incrementViewCount,
  markCandidateAsExcluded,
} from '@/lib/db/queries/candidates'
import { getReviewFieldsConfig, getExclusionsConfig } from '@/lib/db/queries/settings'
import { getConfiguredFieldIds } from '@shared/review-fields'
import { shouldExcludeCandidate, getActiveExclusions } from '@shared/exclusions'
import { enrichCandidateWithAdoData } from '@shared/services/candidate-enrichment.service'
import type { CandidateContext, SuggestionReport, ReviewCandidate } from '@shared/types'

type Candidate = Database['public']['Tables']['candidates']['Row']

// Extended candidate type with dynamic field data from join queries
type CandidateWithDynamicFields = Candidate & {
  field_content?: string | null
  field_label?: string | null
  dynamic_field_id?: string | null
}

// ============================================================================
// RESULT TYPES
// ============================================================================

/**
 * Discriminated union for getNextCandidate results
 * Allows the review page to distinguish between different scenarios
 */
export type GetNextCandidateResult =
  | { status: 'success'; candidate: ReviewCandidate }
  | { status: 'empty'; reason: 'no_fields_configured' | 'no_pending_candidates' | 'all_candidates_excluded' }
  | { status: 'error'; error: string }

/** Maximum candidates to evaluate before giving up (prevents infinite loops) */
const MAX_EXCLUSION_ATTEMPTS = 50

/** Number of candidates to sample for power-of-two-choices selection */
const QUEUE_SAMPLE_SIZE = 5

/**
 * Maps a database Candidate to a ReviewCandidate
 * Uses the dynamic field content stored during sync
 */
export function mapCandidateToReview(candidate: CandidateWithDynamicFields): ReviewCandidate {
  const context = candidate.context as CandidateContext | undefined
  const suggestionReport = (candidate.suggestion_report as SuggestionReport | null) ?? null

  // For dynamic fields, use field_content as the active value
  const fieldContent = candidate.field_content ?? ''
  const fieldLabel = candidate.field_label ?? ''
  const dynamicFieldId = candidate.dynamic_field_id ?? ''

  // Compute content hash from the field content
  const suggestionContentHash = computeSimpleHash(fieldContent)
  const suggestionReady = Boolean(suggestionReport) && candidate.suggestion_hash === suggestionContentHash

  return {
    id: candidate.id,
    slug: candidate.slug,
    title: candidate.title,
    context,
    suggestionScore: candidate.suggestion_score ?? undefined,
    suggestionHash: candidate.suggestion_hash ?? undefined,
    suggestionReport: suggestionReport ?? undefined,
    suggestionUpdatedAt: candidate.suggestion_updated_at ?? undefined,
    kind: candidate.kind,
    sourceCandidateId: candidate.source_candidate_id ?? undefined,
    approvalCount: candidate.approval_count ?? undefined,
    adoWorkItemId: candidate.ado_work_item_id ?? undefined,
    adoChangedDate: candidate.ado_changed_date ?? undefined,
    adoCreatedDate: candidate.ado_created_date ?? undefined,
    // Dynamic field properties
    dynamicFieldId,
    fieldContent,
    fieldLabel,
    activeFieldValue: fieldContent,
    suggestionContentHash,
    suggestionReady,
  }
}

/**
 * Simple hash function for content comparison
 */
function computeSimpleHash(content: string): string {
  let hash = 0
  for (let i = 0; i < content.length; i++) {
    const char = content.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32bit integer
  }
  return hash.toString(16)
}

/**
 * Gets the next pending candidate for review (workspace-scoped)
 * Only returns candidates for currently enabled review fields
 * Applies exclusion rules to filter out low-quality candidates
 *
 * Returns a discriminated union to allow the review page to distinguish between:
 * - success: A candidate is ready for review
 * - empty (no_fields_configured): No review fields have been configured
 * - empty (no_pending_candidates): All caught up - no items pending
 * - empty (all_candidates_excluded): Items exist but all match exclusion rules
 * - error: Something went wrong fetching candidates
 */
export async function getNextCandidate(workspaceId: string): Promise<GetNextCandidateResult> {
  try {
    // Get configured review fields
    const reviewFields = await getReviewFieldsConfig(workspaceId)
    if (reviewFields.length === 0) {
      return { status: 'empty', reason: 'no_fields_configured' }
    }

    const enabledFieldIds = getConfiguredFieldIds(reviewFields)

    // Get active exclusions
    const allExclusions = await getExclusionsConfig(workspaceId)
    const activeExclusions = getActiveExclusions(allExclusions)

    // If no exclusions, use the simple path
    if (activeExclusions.length === 0) {
      const candidate = await getNextPendingCandidateWithFieldFilter(workspaceId, enabledFieldIds)
      if (!candidate) {
        return { status: 'empty', reason: 'no_pending_candidates' }
      }
      const mappedCandidate = mapCandidateToReview(candidate)
      // Enrich with live data from Azure DevOps
      const enrichResult = await enrichCandidateWithAdoData(mappedCandidate, workspaceId)
      if (!enrichResult.success) {
        console.error('Failed to enrich candidate:', enrichResult.error)
      }
      return { status: 'success', candidate: enrichResult.candidate }
    }

    // With exclusions, we need to fetch candidates and evaluate them
    // Keep track of excluded candidate IDs to skip them in subsequent fetches
    const excludedIds: string[] = []
    let attempts = 0

    while (attempts < MAX_EXCLUSION_ATTEMPTS) {
      attempts++

      // Fetch next candidate, excluding ones we've already evaluated
      const candidate = excludedIds.length === 0
        ? await getNextPendingCandidateWithFieldFilter(workspaceId, enabledFieldIds)
        : await getNextPendingCandidateWithFieldFilterExcluding(workspaceId, enabledFieldIds, excludedIds)

      if (!candidate) {
        // No more candidates available
        if (attempts === 1) {
          // First attempt - no candidates at all
          return { status: 'empty', reason: 'no_pending_candidates' }
        }
        // We had candidates but all were excluded
        return { status: 'empty', reason: 'all_candidates_excluded' }
      }

      // Get the dynamic field ID and content (query returns extended type)
      const extendedCandidate = candidate as CandidateWithDynamicFields
      const dynamicFieldId = extendedCandidate.dynamic_field_id ?? ''
      const fieldContent = extendedCandidate.field_content ?? ''

      // Evaluate exclusions for this candidate
      const { excluded } = shouldExcludeCandidate(activeExclusions, dynamicFieldId, fieldContent)

      if (!excluded) {
        // Candidate passes all exclusion checks
        const mappedCandidate = mapCandidateToReview(candidate)
        // Enrich with live data from Azure DevOps
        const enrichResult = await enrichCandidateWithAdoData(mappedCandidate, workspaceId)
        if (!enrichResult.success) {
          console.error('Failed to enrich candidate:', enrichResult.error)
        }
        return { status: 'success', candidate: enrichResult.candidate }
      }

      // Candidate was excluded, add to skip list and continue
      excludedIds.push(candidate.id)
    }

    // Exhausted max attempts - all evaluated candidates were excluded
    return { status: 'empty', reason: 'all_candidates_excluded' }
  } catch (error) {
    console.error('Failed to load next candidate', error)
    return {
      status: 'error',
      error: error instanceof Error ? error.message : 'Failed to load candidates',
    }
  }
}

/**
 * Gets a specific candidate by ID (workspace-scoped)
 */
export async function getCandidateById(id: string, workspaceId: string): Promise<ReviewCandidate | null> {
  try {
    const candidate = await findCandidateById(id, workspaceId)
    if (!candidate) {
      return null
    }
    const mappedCandidate = mapCandidateToReview(candidate)
    // Enrich with live data from Azure DevOps
    const enrichResult = await enrichCandidateWithAdoData(mappedCandidate, workspaceId)
    if (!enrichResult.success) {
      console.error('Failed to enrich candidate:', enrichResult.error)
    }
    return enrichResult.candidate
  } catch (error) {
    console.error('Failed to load candidate by id', error)
    throw error
  }
}
