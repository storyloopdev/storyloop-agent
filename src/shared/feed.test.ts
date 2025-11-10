import type { Candidate } from '@prisma/client'
import { describe, expect, it } from 'vitest'

import { mapCandidateToReview } from '@shared/feed'
import { computeContentHash } from '@shared/services/clarity.service'

function buildCandidate(overrides: Partial<Candidate> = {}): Candidate {
  const title = overrides.title ?? 'Sample title'
  const description = overrides.description ?? 'Sample description'
  const acceptanceCriteria = overrides.acceptanceCriteria ?? '- Sample criterion'

  return {
    id: 'cand-1',
    slug: 'cand-1',
    field: overrides.field ?? 'TITLE',
    title,
    description,
    acceptanceCriteria,
    context: null,
    status: 'PENDING',
    kind: 'ADO_WORK_ITEM',
    approvalCount: 0,
    approvalReached: false,
    clarityScore: overrides.clarityScore ?? 75,
    clarityHash: overrides.clarityHash ?? null,
    clarityReport: overrides.clarityReport ?? null,
    clarityUpdatedAt: null,
    sourceCandidateId: null,
    adoWorkItemId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as Candidate
}

describe('mapCandidateToReview', () => {
  it('marks clarity as ready when the stored hash matches the current content', () => {
    const candidate = buildCandidate()
    const hash = computeContentHash(candidate.title, candidate.description, candidate.acceptanceCriteria)
    candidate.clarityHash = hash
    candidate.clarityReport = {
      clarityScore: 80,
      breakdown: { title: 80, description: 80, acceptanceCriteria: 80 },
      violations: [],
      rationale: 'Looks good',
      suggestedImprovements: {
        title: null,
        description: null,
        acceptanceCriteria: [],
      },
    }

    const reviewCandidate = mapCandidateToReview(candidate)

    expect(reviewCandidate.clarityContentHash).toBe(hash)
    expect(reviewCandidate.clarityReady).toBe(true)
  })

  it('flags clarity as not ready when the hash is missing or mismatched', () => {
    const candidate = buildCandidate({
      clarityHash: 'different-hash',
      clarityReport: {
        clarityScore: 60,
        breakdown: { title: 60, description: 60, acceptanceCriteria: 60 },
        violations: ['INCONSISTENT'],
        rationale: 'Needs adjustments',
        suggestedImprovements: {},
      },
    })

    const reviewCandidate = mapCandidateToReview(candidate)

    expect(reviewCandidate.clarityReady).toBe(false)
  })
})


