import type { Database } from '@/lib/db/database.types'
import { describe, expect, it } from 'vitest'

import { mapCandidateToReview } from '@shared/feed'
import { computeContentHash } from '@shared/services/suggestion.service'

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
    suggestion_score: overrides.suggestion_score ?? 75,
    suggestion_hash: overrides.suggestion_hash ?? null,
    suggestion_report: overrides.suggestion_report ?? null,
    suggestion_updated_at: null,
    source_candidate_id: null,
    ado_work_item_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  } as Candidate
}

describe('mapCandidateToReview', () => {
  it('marks suggestion as ready when the stored hash matches the current content', () => {
    const candidate = buildCandidate()
    const hash = computeContentHash(candidate.title, candidate.description, candidate.acceptance_criteria)
    candidate.suggestion_hash = hash
    candidate.suggestion_report = {
      suggestionScore: 80,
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

    expect(reviewCandidate.suggestionContentHash).toBe(hash)
    expect(reviewCandidate.suggestionReady).toBe(true)
  })

  it('flags suggestion as not ready when the hash is missing or mismatched', () => {
    const candidate = buildCandidate({
      suggestion_hash: 'different-hash',
      suggestion_report: {
        suggestionScore: 60,
        breakdown: { title: 60, description: 60, acceptanceCriteria: 60 },
        violations: ['INCONSISTENT'],
        rationale: 'Needs adjustments',
        suggestedImprovements: {},
      },
    })

    const reviewCandidate = mapCandidateToReview(candidate)

    expect(reviewCandidate.suggestionReady).toBe(false)
  })
})


