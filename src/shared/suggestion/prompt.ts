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

In addition to scoring, classify any quality issues into pattern types:
- VAGUE_LANGUAGE: Imprecise terms lacking measurable criteria ("improve", "fast", "better", "optimize", "enhance")
- MISSING_CONTEXT: Insufficient background, problem statement, or stakeholder context
- TOO_BROAD: Multiple features, unclear scope boundaries, should be split into smaller items
- UNTESTABLE: Acceptance criteria that cannot be objectively verified or measured
- IMPLEMENTATION_DETAIL: Technical solutions instead of business requirements (mentions specific technologies)
- MISSING_ACCEPTANCE_CRITERIA: No clear definition of done or verifiable conditions
- LOW_READABILITY: Complex language, jargon, or poor structure that hinders understanding

For each pattern detected, provide confidence (0-1) and specific evidence (quoted phrases or observations).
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

REVIEWER FEEDBACK:
{{reviewerFeedback}}
`.trim()

export interface ReviewerComment {
  content: string
  fieldId: string | null
}

export function buildSuggestionUserMessage(
  title: string,
  description: string,
  acceptanceCriteria: string[],
  activeRuleDetails: SuggestionRule[],
  reviewerComments?: ReviewerComment[],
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

  const formattedFeedback = formatReviewerFeedback(reviewerComments)

  return USER_TEMPLATE.replace('{{title}}', safeTitle)
    .replace('{{description}}', safeDescription)
    .replace('{{acceptanceCriteria}}', formattedAC)
    .replace('{{activeRules}}', formattedRules)
    .replace('{{reviewerFeedback}}', formattedFeedback)
}

/**
 * Format reviewer comments for inclusion in AI prompt
 */
function formatReviewerFeedback(comments?: ReviewerComment[]): string {
  if (!comments || comments.length === 0) {
    return '(no reviewer feedback yet)'
  }

  return comments
    .map((c) => {
      const fieldLabel = c.fieldId ? `[${c.fieldId}] ` : ''
      return `- ${fieldLabel}${c.content}`
    })
    .join('\n')
}

export const PATTERN_TYPES = [
  'VAGUE_LANGUAGE',
  'MISSING_CONTEXT',
  'TOO_BROAD',
  'UNTESTABLE',
  'IMPLEMENTATION_DETAIL',
  'MISSING_ACCEPTANCE_CRITERIA',
  'LOW_READABILITY',
] as const

export type PatternType = typeof PATTERN_TYPES[number]

export const FIELD_TYPES = ['TITLE', 'DESCRIPTION', 'ACCEPTANCE_CRITERIA'] as const

export type FieldType = typeof FIELD_TYPES[number]

export const SUGGESTION_RESPONSE_SCHEMA = {
  name: 'SuggestionScoreResponse',
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['suggestionScore', 'breakdown', 'violations', 'rationale', 'suggestedImprovements', 'patternClassifications'],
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
      patternClassifications: {
        type: 'array',
        description: 'Quality issues detected in the work item, classified by type with evidence',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['type', 'confidence', 'evidence', 'fieldType'],
          properties: {
            type: {
              type: 'string',
              enum: ['VAGUE_LANGUAGE', 'MISSING_CONTEXT', 'TOO_BROAD', 'UNTESTABLE', 'IMPLEMENTATION_DETAIL', 'MISSING_ACCEPTANCE_CRITERIA', 'LOW_READABILITY'],
              description: 'Category of the quality issue',
            },
            confidence: {
              type: 'number',
              minimum: 0,
              maximum: 1,
              description: 'Confidence score from 0 to 1',
            },
            evidence: {
              type: 'array',
              items: { type: 'string' },
              description: 'Specific phrases or observations that triggered this classification',
            },
            fieldType: {
              type: 'string',
              enum: ['TITLE', 'DESCRIPTION', 'ACCEPTANCE_CRITERIA'],
              description: 'Which field contains the issue',
            },
          },
        },
      },
    },
  },
} as const

