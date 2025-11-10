import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@shared/repositories/candidate.repository', () => ({
  candidateRepository: {
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
}))

vi.mock('@shared/db', () => ({
  prisma: {
    candidate: {
      findFirst: vi.fn(),
    },
  },
}))

vi.mock('@shared/services/clarity.service', () => ({
  clarityService: {
    evaluate: vi.fn(),
  },
}))

import type { Candidate } from '@prisma/client'

import { prisma } from '@shared/db'
import { candidateRepository } from '@shared/repositories/candidate.repository'
import { clarityService } from '@shared/services/clarity.service'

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
  acceptanceCriteria: 'Original AC',
  context: null,
  status: 'PENDING',
  adoWorkItemId: null,
  kind: 'ADO_WORK_ITEM',
  approvalCount: 0,
  approvalReached: false,
  clarityScore: 40,
  clarityHash: 'hash',
  clarityReport: {
    clarityScore: 40,
    breakdown: { title: 30, description: 40, acceptanceCriteria: 50 },
    violations: [],
    rationale: 'Needs work',
    suggestedImprovements: { description: 'Improved description' },
  },
  clarityUpdatedAt: new Date(),
  sourceCandidateId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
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
    ;(prisma.candidate.findFirst as unknown as vi.Mock).mockResolvedValue(null)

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
    ;(prisma.candidate.findFirst as unknown as vi.Mock).mockResolvedValue({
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
      clarityReport: {
        clarityScore: 80,
        breakdown: { title: 80, description: 80, acceptanceCriteria: 80 },
        violations: [],
        rationale: 'Looks good',
        suggestedImprovements: {},
      },
    })
    ;(prisma.candidate.findFirst as unknown as vi.Mock).mockResolvedValue(null)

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
  ;(clarityService.evaluate as unknown as vi.Mock).mockResolvedValue({
    status: 'scored',
    hash: 'hash',
    report:
      (value?.clarityReport as Record<string, unknown>) ??
      (defaultCandidate.clarityReport as Record<string, unknown>),
    raw: {},
    completedAt: new Date(),
  })
}

