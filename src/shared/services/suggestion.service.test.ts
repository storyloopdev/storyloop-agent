import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/db/queries/settings', () => ({
  getSettings: vi.fn(),
}))

vi.mock('../crypto/encryption', () => ({
  decrypt: vi.fn((value: string) => value),
}))

import { suggestionService } from './suggestion.service'
import { getSettings } from '@/lib/db/queries/settings'
import type { SuggestionEvaluationOutcome } from './suggestion.service'

const mockedGetSettings = getSettings as unknown as ReturnType<typeof vi.fn>

const MOCK_CONFIG = {
  suggestionEndpoint: 'https://example.openai.azure.com',
  suggestionDeployment: 'gpt-4o-mini',
  suggestionApiKeyEncrypted: 'test-key',
  suggestionRules: ['USER_GOAL_FRAMING', 'NO_VAGUE_LANGUAGE'],
}

const MOCK_RESPONSE = {
  suggestionScore: 82,
  breakdown: {
    title: 80,
    description: 85,
    acceptanceCriteria: 78,
  },
  violations: ['NO_PERSONA', 'NOT_TESTABLE_AC'],
  rationale: 'AC lacks persona context and measurable verification.',
  suggestedImprovements: {
    title: null,
    description: null,
    acceptanceCriteria: [
      'Given a signed-in customer…',
      'When they submit feedback…',
      'Then the system stores the request for triage.',
    ],
  },
}

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  vi.clearAllMocks()
  fetchMock = vi.fn(async (_url, init: RequestInit) => {
    if (!init?.body || typeof init.body !== 'string') {
      throw new Error('Expected JSON request body')
    }
    return {
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify(MOCK_RESPONSE),
            },
          },
        ],
      }),
    }
  })
  global.fetch = fetchMock as unknown as typeof global.fetch
})

afterEach(() => {
  vi.resetAllMocks()
})

describe('suggestionService.evaluate', () => {
  it('returns disabled when suggestion config is missing', async () => {
    mockedGetSettings.mockResolvedValueOnce(null)

    const result = await suggestionService.evaluate({
      title: 'As a reviewer, I want guidance so I can approve work confidently.',
      description: '',
      acceptanceCriteria: '',
    })

    expect(result.status).toBe<'disabled'>('disabled')
    expect((result as Extract<SuggestionEvaluationOutcome, { status: 'disabled' }>).reason).toMatch(
      /not configured/i,
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('skips recalculation when hash and report are unchanged', async () => {
    mockedGetSettings.mockResolvedValue(MOCK_CONFIG)

    const baseInput = {
      title: 'As a product manager, I want to prioritize backlog cleanup so that delivery stays predictable.',
      description: 'Use INVEST so we avoid vague or oversized work items.',
      acceptanceCriteria: '- Given a backlog item\n- When the reviewer picks **No**\n- Then we flag it for refinement',
    }

    const firstResult = await suggestionService.evaluate(baseInput, { force: true })
    expect(firstResult.status).toBe<'scored'>('scored')
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const requestPayload = JSON.parse(
      (fetchMock.mock.calls[0]?.[1]?.body as string) ?? '{}',
    ) as { messages: Array<{ content: string }> }

    expect(requestPayload.messages?.[1]?.content).toContain('ACCEPTANCE CRITERIA (bulleted):')
    expect(requestPayload.messages?.[1]?.content).toContain('- Given a backlog item')

    const secondResult = await suggestionService.evaluate({
      ...baseInput,
      previousHash: firstResult.status === 'scored' ? firstResult.hash : undefined,
      previousReport: firstResult.status === 'scored' ? firstResult.report : undefined,
    })

    expect(secondResult.status).toBe<'skipped'>('skipped')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

