import type { Database } from '@/lib/db/database.types'
import { describe, expect, it } from 'vitest'

import { mapCandidateToReview } from '@shared/feed'
import { computeContentHash } from '@shared/services/clarity.service'

type Candidate = Database['public']['Tables']['candidates']['Row']

function buildCandidate(overrides: Partial<Candidate> = {}): Candidate {
  const title = overrides.title ?? 'Sample title'
  const description = overrides.description ?? 'Sample description'
  const acceptance_criteria = overrides.acceptance_criteria ?? '- Sample criterion'

  return {
    id: 'cand-1',
    slug: 'cand-1',
    field: overrides.field ?? 'TITLE',
    title,
    description,
    acceptance_criteria,
    context: null,
    status: 'PENDING',
    kind: 'ADO_WORK_ITEM',
    approval_count: 0,
    approval_reached: false,
    clarity_score: overrides.clarity_score ?? 75,
    clarity_hash: overrides.clarity_hash ?? null,
    clarity_report: overrides.clarity_report ?? null,
    clarity_updated_at: null,
    source_candidate_id: null,
    ado_work_item_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  } as Candidate
}

describe('mapCandidateToReview', () => {
  it('marks clarity as ready when the stored hash matches the current content', () => {
    const candidate = buildCandidate()
    const hash = computeContentHash(candidate.title, candidate.description, candidate.acceptance_criteria)
    candidate.clarity_hash = hash
    candidate.clarity_report = {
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
      clarity_hash: 'different-hash',
      clarity_report: {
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


