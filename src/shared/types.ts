export type VoteResolution = 'YES' | 'NO'

export type CandidateKind = 'ADO_WORK_ITEM' | 'AI_SUGGESTION' | 'APPROVED_SUGGESTION'

/**
 * Context contains ADO field values keyed by their reference name (e.g., "System.State")
 */
export type CandidateContext = Record<string, unknown>

export interface SuggestionBreakdown {
  title: number
  description: number
  acceptanceCriteria: number
}

export interface SuggestionReport {
  suggestionScore: number
  breakdown: SuggestionBreakdown
  violations: string[]
  rationale: string
  suggestedImprovements: {
    title: string | null
    description: string | null
    acceptanceCriteria: string[]
  }
}

export interface Candidate {
  id: string
  slug: string
  title: string | null
  context?: CandidateContext
  suggestionScore?: number
  suggestionHash?: string | null
  suggestionReport?: SuggestionReport | null
  suggestionUpdatedAt?: string | null
  kind: CandidateKind
  sourceCandidateId?: string | null
  approvalCount?: number
  // ADO change tracking fields (populated for ADO_WORK_ITEM kind)
  adoWorkItemId?: string | null
  adoChangedDate?: string | null
  adoCreatedDate?: string | null
  // Dynamic field system
  dynamicFieldId: string
  fieldContent: string
  fieldLabel: string
}

export interface ReviewCandidate extends Candidate {
  /** Content of the field being reviewed */
  activeFieldValue: string
  suggestionContentHash: string
  suggestionReady: boolean
}

export interface VotePayload {
  candidateId: string
  dynamicFieldId: string
  resolution: VoteResolution
}

export interface VoteResponse {
  nextCandidate: ReviewCandidate | null
  pointsAwarded: number
}

