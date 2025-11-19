import type { MetadataFieldId } from './metadata'

export type Field = 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA'

export type VoteResolution = 'YES' | 'NO'

export type CandidateKind = 'ADO_WORK_ITEM' | 'AI_SUGGESTION' | 'APPROVED_SUGGESTION'

export type CandidateContext = Partial<Record<MetadataFieldId, string>>

export interface ClarityBreakdown {
  title: number
  description: number
  acceptanceCriteria: number
}

export interface ClarityReport {
  clarityScore: number
  breakdown: ClarityBreakdown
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
  field: Field
  // Text fields are optional for ADO_WORK_ITEM (fetched on-demand), required for AI_SUGGESTION
  title: string | null
  description: string | null
  acceptanceCriteria: string | null
  context?: CandidateContext
  clarityScore?: number
  clarityHash?: string | null
  clarityReport?: ClarityReport | null
  clarityUpdatedAt?: string | null
  kind: CandidateKind
  sourceCandidateId?: string | null
  approvalCount?: number
  // ADO change tracking fields (populated for ADO_WORK_ITEM kind)
  adoWorkItemId?: string | null
  adoChangedDate?: string | null
  adoCreatedDate?: string | null
}

export interface ReviewCandidate extends Candidate {
  activeFieldValue: string
  clarityContentHash: string
  clarityReady: boolean
}

export interface VotePayload {
  candidateId: string
  field: Field
  resolution: VoteResolution
}

export interface VoteResponse {
  nextCandidate: ReviewCandidate | null
  pointsAwarded: number
}

