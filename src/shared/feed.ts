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
 *
 * Uses a fair distribution algorithm:
 * 1. Lottery Scheduling: Weighted random selection (suggestions + votes = more tickets)
 * 2. Power of Two Choices: From K samples, pick least-viewed to distribute load
 * 3. Post-enrichment Exclusions: Check exclusions AFTER fetching from ADO
 * 4. Permanent Exclusion: Mark excluded candidates as EXCLUDED status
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

    // Get active exclusions (loaded once, evaluated per candidate)
    const allExclusions = await getExclusionsConfig(workspaceId)
    const activeExclusions = getActiveExclusions(allExclusions)

    let attempts = 0
    let hadCandidates = false

    while (attempts < MAX_EXCLUSION_ATTEMPTS) {
      attempts++

      // Step 1: Lottery Scheduling - Get K weighted random candidates
      const candidates = await getWeightedRandomCandidates(workspaceId, enabledFieldIds, QUEUE_SAMPLE_SIZE)

      if (candidates.length === 0) {
        // No more candidates available
        if (!hadCandidates) {
          return { status: 'empty', reason: 'no_pending_candidates' }
        }
        // We had candidates but all were excluded
        return { status: 'empty', reason: 'all_candidates_excluded' }
      }

      hadCandidates = true

      // Step 2: Power of Two Choices - Select candidate with lowest view count
      const selectedCandidate = selectLeastViewedCandidate(candidates)
      if (!selectedCandidate) {
        continue // Shouldn't happen, but handle gracefully
      }

      // Step 3: Map and enrich with live data from Azure DevOps
      const mappedCandidate = mapCandidateToReview(selectedCandidate as CandidateWithDynamicFields)
      const enrichResult = await enrichCandidateWithAdoData(mappedCandidate, workspaceId)

      if (!enrichResult.success) {
        console.error('Failed to enrich candidate:', enrichResult.error)
        // Continue with unenriched candidate - let the UI handle display
      }

      const enrichedCandidate = enrichResult.candidate

      // Step 4a: Implicit exclusion for empty content (safety net)
      const hasContent = enrichedCandidate.activeFieldValue?.trim()
      if (!hasContent) {
        await markCandidateAsExcluded(selectedCandidate.id, workspaceId, 'Field content is empty')
        continue
      }

      // Step 4b: Check user-configured exclusions AFTER enrichment
      if (activeExclusions.length > 0) {
        const { excluded, matchedExclusions } = shouldExcludeCandidate(
          activeExclusions,
          enrichedCandidate.dynamicFieldId,
          enrichedCandidate.activeFieldValue
        )

        if (excluded) {
          // Mark candidate as EXCLUDED so it won't appear again
          const exclusionReason = matchedExclusions
            .map(e => e.reason)
            .filter(Boolean)
            .join(', ')

          await markCandidateAsExcluded(selectedCandidate.id, workspaceId, exclusionReason)

          // Continue to find next non-excluded candidate
          continue
        }
      }

      // Step 5: Increment view count for distribution tracking
      await incrementViewCount(selectedCandidate.id, workspaceId)

      // Success - return the enriched candidate
      return { status: 'success', candidate: enrichedCandidate }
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
