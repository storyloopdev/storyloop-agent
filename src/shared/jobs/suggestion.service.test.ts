import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@shared/db', () => ({
  db: {
    candidate: {
      findFirst: vi.fn(),
    },
  },
}))

vi.mock('@shared/services/suggestion.service', () => ({
  suggestionService: {
    evaluate: vi.fn(),
  },
}))

import type { Database } from '@/lib/db/database.types'

import { db } from '@shared/db'

type Candidate = Database['public']['Tables']['candidates']['Row']
import { suggestionService } from '@shared/services/suggestion.service'

import {
  type SuggestionRateLimiter,
  processSuggestionJob,
  type SuggestionJobPayload,
} from './suggestion.service'

const defaultCandidate: Candidate = {
  id: 'cand-1',
  slug: 'cand-1',
  field: 'DESCRIPTION',
  title: 'Original title',
  description: 'Original description',
  acceptance_criteria: 'Original AC',
  context: null,
  status: 'PENDING',
  ado_work_item_id: null,
  kind: 'ADO_WORK_ITEM',
  approval_count: 0,
  approval_reached: false,
  suggestion_score: 40,
  suggestion_hash: 'hash',
  suggestion_report: {
    suggestionScore: 40,
    breakdown: { title: 30, description: 40, acceptanceCriteria: 50 },
    violations: [],
    rationale: 'Needs work',
    suggestedImprovements: { description: 'Improved description' },
  },
  suggestion_updated_at: new Date().toISOString(),
  source_candidate_id: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
}

const mockRateLimiter: SuggestionRateLimiter = {
  estimateTokens: vi.fn().mockReturnValue(1000),
  checkLimit: vi.fn().mockResolvedValue(0),
  recordUsage: vi.fn(),
  getStatus: vi.fn().mockReturnValue({
    tokensAvailable: 1000,
    tokensMax: 1000,
    requestsAvailable: 60,
    requestsMax: 60,
    hourlyCost: '0.00',
    hourlyCostMax: 5,
    utilizationPercent: 0,
  }),
}

const logger = vi.fn()

describe('processSuggestionJob', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('creates a suggestion when improvements exist', async () => {
    jestCandidate(defaultCandidate)
    ;(db.candidate.findFirst as unknown as vi.Mock).mockResolvedValue(null)

    const result = await processSuggestionJob(
      payload({ candidateId: defaultCandidate.id }),
      {
        logger,
        workerId: 'worker-1',
        rateLimiter: mockRateLimiter,
      }
    )

    expect(result.status).toBe('created')
    expect(candidateRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        isSuggestion: true,
        sourceCandidateId: defaultCandidate.id,
      })
    )
  })

  it('skips when candidate is missing', async () => {
    jestCandidate(null)

    const result = await processSuggestionJob(payload({ candidateId: 'missing' }), { logger })

    expect(result.status).toBe('missing')
    expect(candidateRepository.create).not.toHaveBeenCalled()
  })

  it('skips when suggestion already exists', async () => {
    jestCandidate(defaultCandidate)
    ;(db.candidate.findFirst as unknown as vi.Mock).mockResolvedValue({
      id: 'suggestion-1',
    })

    const result = await processSuggestionJob(
      payload({ candidateId: defaultCandidate.id }),
      { logger }
    )

    expect(result.status).toBe('skipped')
    expect(result.reason).toMatch(/already exists/i)
    expect(candidateRepository.create).not.toHaveBeenCalled()
  })

  it('skips when no improvements available', async () => {
    jestCandidate({
      ...defaultCandidate,
      suggestionReport: {
        suggestionScore: 80,
        breakdown: { title: 80, description: 80, acceptanceCriteria: 80 },
        violations: [],
        rationale: 'Looks good',
        suggestedImprovements: {},
      },
    })
    ;(db.candidate.findFirst as unknown as vi.Mock).mockResolvedValue(null)

    const result = await processSuggestionJob(
      payload({ candidateId: defaultCandidate.id }),
      { logger }
    )

    expect(result.status).toBe('skipped')
    expect(result.reason).toMatch(/No actionable improvements/i)
    expect(candidateRepository.create).not.toHaveBeenCalled()
  })
})

function payload(overrides: Partial<SuggestionJobPayload>): SuggestionJobPayload {
  return {
    candidateId: 'cand-1',
    triggeredBy: 'user-1',
    ...overrides,
  }
}

function jestCandidate(value: Candidate | null) {
  ;(candidateRepository.findById as unknown as vi.Mock).mockResolvedValue(value)
  ;(candidateRepository.create as unknown as vi.Mock).mockResolvedValue({
    ...defaultCandidate,
    id: 'suggestion-1',
    isSuggestion: true,
    sourceCandidateId: value?.id ?? null,
  })
  ;(suggestionService.evaluate as unknown as vi.Mock).mockResolvedValue({
    status: 'scored',
    hash: 'hash',
    report:
      (value?.suggestionReport as Record<string, unknown>) ??
      (defaultCandidate.suggestionReport as Record<string, unknown>),
    raw: {},
    completedAt: new Date(),
  })
}

