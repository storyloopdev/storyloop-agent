import type { Database } from '@/lib/db/database.types'
import { findCandidateById, getNextPendingCandidate } from '@/lib/db/queries/candidates'
import { computeContentHash } from '@shared/services/suggestion.service'
import { fetchWorkItemById } from '@shared/ado/fetch-by-id'
import { getAdoConfiguration } from '@/lib/db/queries/settings'
import { decrypt } from '@shared/crypto/encryption'
import type { CandidateContext, SuggestionReport, ReviewCandidate } from '@shared/types'
import type { ADOConfig } from '@shared/ado-client'

type Candidate = Database['public']['Tables']['candidates']['Row']
type Field = 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA'

/**
 * Maps a database Candidate to a ReviewCandidate with the active field value
 * For ADO work items, fetches fresh data from Azure DevOps on-demand
 * For AI suggestions, uses stored data
 */
export async function mapCandidateToReview(candidate: Candidate, workspaceId: string): Promise<ReviewCandidate> {
  let title: string
  let description: string
  let acceptanceCriteria: string
  let context: CandidateContext | undefined

  // Fetch data based on candidate kind
  if (candidate.kind === 'ADO_WORK_ITEM' && candidate.ado_work_item_id) {
    // Fetch from Azure DevOps on-demand
    const adoConfig = await getAdoConfiguration(workspaceId)
    if (!adoConfig) {
      throw new Error('Azure DevOps configuration not found')
    }

    const adoData = await fetchWorkItemById(
      {
        organization: adoConfig.organization,
        project: adoConfig.project,
        patToken: decrypt(adoConfig.pat_token_encrypted!),
      } as ADOConfig,
      candidate.ado_work_item_id,
    )

    title = adoData.title
    description = adoData.description
    acceptanceCriteria = adoData.acceptanceCriteria

    // Merge ADO metadata with stored context
    context = {
      ...(candidate.context as CandidateContext | undefined),
      ...adoData.metadata,
    }
  } else {
    // For AI suggestions, use stored data
    title = candidate.title || ''
    description = candidate.description || ''
    acceptanceCriteria = candidate.acceptance_criteria || ''
    context = candidate.context as CandidateContext | undefined
  }

  const field = candidate.field as Field
  const suggestionContentHash = computeContentHash(
    title,
    description,
    acceptanceCriteria,
  )
  const suggestionReport = (candidate.suggestion_report as SuggestionReport | null) ?? null
  const suggestionReady = Boolean(suggestionReport) && candidate.suggestion_hash === suggestionContentHash

  return {
    id: candidate.id,
    slug: candidate.slug,
    field,
    title,
    description,
    acceptanceCriteria,
    context,
    suggestionScore: candidate.suggestion_score ?? undefined,
    suggestionHash: candidate.suggestion_hash ?? undefined,
    suggestionReport: suggestionReport ?? undefined,
    suggestionUpdatedAt: candidate.suggestion_updated_at ?? undefined,
    kind: candidate.kind,
    sourceCandidateId: candidate.source_candidate_id ?? undefined,
    approvalCount: candidate.approval_count ?? undefined,
    activeFieldValue:
      field === 'TITLE'
        ? title
        : field === 'ACCEPTANCE_CRITERIA'
          ? acceptanceCriteria
          : description,
    suggestionContentHash,
    suggestionReady,
  }
}

/**
 * Gets the next pending candidate for review (workspace-scoped).
 * Prioritizes candidates from Azure DevOps (with adoWorkItemId).
 * Fetches ADO data on-demand for fresh content.
 */
export async function getNextCandidate(workspaceId: string): Promise<ReviewCandidate | null> {
  try {
    const candidate = await getNextPendingCandidate(workspaceId)

    if (!candidate) {
      return null
    }

    return await mapCandidateToReview(candidate, workspaceId)
  } catch (error) {
    console.error('Failed to load next candidate', error)
    throw error
  }
}

/**
 * Gets a specific candidate by ID (workspace-scoped)
 * Fetches ADO data on-demand for fresh content.
 */
export async function getCandidateById(id: string, workspaceId: string): Promise<ReviewCandidate | null> {
  try {
    const candidate = await findCandidateById(id, workspaceId)
    return candidate ? await mapCandidateToReview(candidate, workspaceId) : null
  } catch (error) {
    console.error('Failed to load candidate by id', error)
    throw error
  }
}

