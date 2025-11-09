export type ClarityRuleId =
  | 'USER_GOAL_FRAMING'
  | 'IDENTIFIABLE_PERSONA'
  | 'TESTABLE_ACCEPTANCE_CRITERIA'
  | 'NO_VAGUE_LANGUAGE'
  | 'ITERATION_SIZED'

export interface ClarityRule {
  id: ClarityRuleId
  title: string
  description: string
  defaultOn?: boolean
  reference?: string
}

export const DEFAULT_CLARITY_RULES: ClarityRule[] = [
  {
    id: 'USER_GOAL_FRAMING',
    title: 'Framed around a user goal',
    description: 'Story communicates value using “As a <persona>, I want <goal> so that <benefit>” or equivalent.',
    defaultOn: true,
    reference: 'Agile Alliance – INVEST',
  },
  {
    id: 'IDENTIFIABLE_PERSONA',
    title: 'Persona is identifiable',
    description: 'Persona reflects a real user or stakeholder, not a system or component.',
    defaultOn: true,
    reference: 'INCOSE – Well-formed requirements',
  },
  {
    id: 'TESTABLE_ACCEPTANCE_CRITERIA',
    title: 'Acceptance criteria are testable',
    description: 'Criteria are bulletized, verifiable, and preferably in Given/When/Then form.',
    defaultOn: true,
    reference: 'AltexSoft – Acceptance Criteria Best Practices',
  },
  {
    id: 'NO_VAGUE_LANGUAGE',
    title: 'Avoids vague terms',
    description: 'No ambiguous adjectives/adverbs like “fast”, “easy”, or “robust” without measurable qualifiers.',
    defaultOn: true,
    reference: 'INCOSE – Clarity & ambiguity',
  },
  {
    id: 'ITERATION_SIZED',
    title: 'Sized for one iteration',
    description: 'Story is small and estimable enough to complete within a single iteration.',
    defaultOn: true,
    reference: 'Definition of Ready – Atlassian',
  },
]

export const DEFAULT_ACTIVE_CLARITY_RULE_IDS: ClarityRuleId[] = DEFAULT_CLARITY_RULES.filter(
  (rule) => rule.defaultOn !== false,
).map((rule) => rule.id)

export const CLARITY_RULE_IDS = DEFAULT_CLARITY_RULES.map((rule) => rule.id) as readonly ClarityRuleId[]
export const CLARITY_RULES_BY_ID: Record<ClarityRuleId, ClarityRule> = DEFAULT_CLARITY_RULES.reduce(
  (acc, rule) => {
    acc[rule.id] = rule
    return acc
  },
  {} as Record<ClarityRuleId, ClarityRule>,
)

export type ClarityViolationCode =
  | 'NO_PERSONA'
  | 'AMBIGUOUS_TERM'
  | 'NO_BENEFIT'
  | 'NOT_TESTABLE_AC'
  | 'TOO_BIG'
  | 'SOLUTION_BIAS'

export const CLARITY_VIOLATION_DICTIONARY: Record<ClarityViolationCode, string> = {
  NO_PERSONA: 'Missing or system-centric persona',
  AMBIGUOUS_TERM: 'Ambiguous or subjective language',
  NO_BENEFIT: 'Benefit/outcome not articulated',
  NOT_TESTABLE_AC: 'Acceptance criteria not testable',
  TOO_BIG: 'Scope too large for a single iteration',
  SOLUTION_BIAS: 'Contains solution or implementation detail',
}

