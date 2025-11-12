import type { Database } from '@/lib/db/database.types'
import { findCandidateById, getNextPendingCandidate } from '@/lib/db/queries/candidates'
import { computeContentHash } from '@shared/services/clarity.service'
import { fetchWorkItemById } from '@shared/ado/fetch-by-id'
import { getAdoConfiguration } from '@/lib/db/queries/settings'
import { decrypt } from '@shared/crypto/encryption'
import type { CandidateContext, ClarityReport, ReviewCandidate } from '@shared/types'
import type { ADOConfig } from '@shared/ado-client'

type Candidate = Database['public']['Tables']['candidates']['Row']
type Field = 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA'

/**
 * Maps a database Candidate to a ReviewCandidate with the active field value
 * For ADO work items, fetches fresh data from Azure DevOps on-demand
 * For AI suggestions, uses stored data
 */
export async function mapCandidateToReview(candidate: Candidate, organizationId: string): Promise<ReviewCandidate> {
  let title: string
  let description: string
  let acceptanceCriteria: string
  let context: CandidateContext | undefined

  // Fetch data based on candidate kind
  if (candidate.kind === 'ADO_WORK_ITEM' && candidate.ado_work_item_id) {
    // Fetch from Azure DevOps on-demand
    const adoConfig = await getAdoConfiguration(organizationId)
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
    title = candidate.title
    description = candidate.description
    acceptanceCriteria = candidate.acceptance_criteria
    context = candidate.context as CandidateContext | undefined
  }

  const field = candidate.field as Field
  const clarityContentHash = computeContentHash(
    title,
    description,
    acceptanceCriteria,
  )
  const clarityReport = (candidate.clarity_report as ClarityReport | null) ?? null
  const clarityReady = Boolean(clarityReport) && candidate.clarity_hash === clarityContentHash

  return {
    id: candidate.id,
    slug: candidate.slug,
    field,
    title,
    description,
    acceptanceCriteria,
    context,
    clarityScore: candidate.clarity_score ?? undefined,
    clarityHash: candidate.clarity_hash ?? undefined,
    clarityReport: clarityReport ?? undefined,
    clarityUpdatedAt: candidate.clarity_updated_at ?? undefined,
    kind: candidate.kind,
    sourceCandidateId: candidate.source_candidate_id ?? undefined,
    approvalCount: candidate.approval_count ?? undefined,
    activeFieldValue:
      field === 'TITLE'
        ? title
        : field === 'ACCEPTANCE_CRITERIA'
          ? acceptanceCriteria
          : description,
    clarityContentHash,
    clarityReady,
  }
}

/**
 * Gets the next pending candidate for review (organization-scoped).
 * Prioritizes candidates from Azure DevOps (with adoWorkItemId).
 * Fetches ADO data on-demand for fresh content.
 */
export async function getNextCandidate(organizationId: string): Promise<ReviewCandidate | null> {
  try {
    const candidate = await getNextPendingCandidate(organizationId)

    if (!candidate) {
      return null
    }

    return await mapCandidateToReview(candidate, organizationId)
  } catch (error) {
    console.error('Failed to load next candidate', error)
    throw error
  }
}

/**
 * Gets a specific candidate by ID (organization-scoped)
 * Fetches ADO data on-demand for fresh content.
 */
export async function getCandidateById(id: string, organizationId: string): Promise<ReviewCandidate | null> {
  try {
    const candidate = await findCandidateById(id, organizationId)
    return candidate ? await mapCandidateToReview(candidate, organizationId) : null
  } catch (error) {
    console.error('Failed to load candidate by id', error)
    throw error
  }
}

