import { Field, Candidate } from '@prisma/client'

import { candidateRepository } from '@shared/repositories/candidate.repository'
import { computeContentHash } from '@shared/services/clarity.service'
import type { CandidateContext, ClarityReport, ReviewCandidate } from '@shared/types'

/**
 * Maps a database Candidate to a ReviewCandidate with the active field value
 */
export function mapCandidateToReview(candidate: Candidate): ReviewCandidate {
  const field = candidate.field as Field
  const clarityContentHash = computeContentHash(
    candidate.title,
    candidate.description,
    candidate.acceptanceCriteria,
  )
  const clarityReport = (candidate.clarityReport as ClarityReport | null) ?? null
  const clarityReady = Boolean(clarityReport) && candidate.clarityHash === clarityContentHash

  return {
    id: candidate.id,
    slug: candidate.slug,
    field,
    title: candidate.title,
    description: candidate.description,
    acceptanceCriteria: candidate.acceptanceCriteria,
    context: candidate.context as CandidateContext | undefined,
    clarityScore: candidate.clarityScore ?? undefined,
    clarityHash: candidate.clarityHash ?? undefined,
    clarityReport: clarityReport ?? undefined,
    clarityUpdatedAt: candidate.clarityUpdatedAt ? candidate.clarityUpdatedAt.toISOString() : undefined,
    kind: candidate.kind,
    sourceCandidateId: candidate.sourceCandidateId ?? undefined,
    approvalCount: candidate.approvalCount ?? undefined,
    activeFieldValue:
      field === 'TITLE'
        ? candidate.title
        : field === 'ACCEPTANCE_CRITERIA'
          ? candidate.acceptanceCriteria
          : candidate.description,
    clarityContentHash,
    clarityReady,
  }
}

/**
 * Gets the next pending candidate for review.
 * Prioritizes candidates from Azure DevOps (with adoWorkItemId).
 */
export async function getNextCandidate(): Promise<ReviewCandidate | null> {
  try {
    const candidate = await candidateRepository.getNextPending()

    if (!candidate) {
      return null
    }

    return mapCandidateToReview(candidate)
  } catch (error) {
    console.error('Failed to load next candidate', error)
    throw error
  }
}

/**
 * Gets a specific candidate by ID
 */
export async function getCandidateById(id: string): Promise<ReviewCandidate | null> {
  try {
    const candidate = await candidateRepository.findById(id)
    return candidate ? mapCandidateToReview(candidate) : null
  } catch (error) {
    console.error('Failed to load candidate by id', error)
    throw error
  }
}

