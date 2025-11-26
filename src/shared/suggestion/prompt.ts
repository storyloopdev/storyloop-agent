import type { SuggestionRule } from './rules'

export const SUGGESTION_SYSTEM_PROMPT = `
You are evaluating the clarity and readiness of a single work item (user story/requirement).
Judge the Title, Description, and Acceptance Criteria against:
1) INVEST
2) Well-formed requirement traits (clear, unambiguous, complete, consistent, feasible, verifiable)
3) Team rules (provided)
4) Acceptance Criteria quality (specific, testable; Given/When/Then preferred)

Penalize: ambiguity, missing persona/goal/benefit, solution bias, oversized scope, non-testable AC.
Do not propose UI/implementation. Keep feedback concise and actionable.
Return the JSON schema exactly as specified.
`.trim()

const USER_TEMPLATE = `
TITLE:
{{title}}

DESCRIPTION (markdown allowed):
{{description}}

ACCEPTANCE CRITERIA (bulleted):
{{acceptanceCriteria}}

ACTIVE RULES:
{{activeRules}}
`.trim()

export function buildSuggestionUserMessage(
  title: string,
  description: string,
  acceptanceCriteria: string[],
  activeRuleDetails: SuggestionRule[],
): string {
  const safeTitle = title?.trim() || '(no title provided)'
  const safeDescription = description?.trim() || '(no description provided)'

  const formattedAC =
    acceptanceCriteria.length > 0
      ? acceptanceCriteria.map((ac) => `- ${ac.trim() || '[empty]'}`).join('\n')
      : '- (no acceptance criteria provided)'

  const formattedRules =
    activeRuleDetails.length > 0
      ? activeRuleDetails
          .map((rule) => `- ${rule.title}: ${rule.description}`)
          .join('\n')
      : '- (no active rules configured)'

  return USER_TEMPLATE.replace('{{title}}', safeTitle)
    .replace('{{description}}', safeDescription)
    .replace('{{acceptanceCriteria}}', formattedAC)
    .replace('{{activeRules}}', formattedRules)
}

export const SUGGESTION_RESPONSE_SCHEMA = {
  name: 'SuggestionScoreResponse',
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['suggestionScore', 'breakdown', 'violations', 'rationale', 'suggestedImprovements'],
    properties: {
      suggestionScore: {
        description: 'Overall score from 0-100',
        type: 'integer',
        minimum: 0,
        maximum: 100,
      },
      breakdown: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'description', 'acceptanceCriteria'],
        properties: {
          title: { type: 'integer', minimum: 0, maximum: 100 },
          description: { type: 'integer', minimum: 0, maximum: 100 },
          acceptanceCriteria: { type: 'integer', minimum: 0, maximum: 100 },
        },
      },
      violations: {
        type: 'array',
        items: { type: 'string' },
      },
      rationale: {
        type: 'string',
        description: '1-3 sentences on the top gaps and how to fix them.',
      },
      suggestedImprovements: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'description', 'acceptanceCriteria'],
        properties: {
          title: {
            type: ['string', 'null'],
          },
          description: {
            type: ['string', 'null'],
          },
          acceptanceCriteria: {
            type: 'array',
            items: { type: 'string' },
          },
        },
      },
    },
  },
} as const

