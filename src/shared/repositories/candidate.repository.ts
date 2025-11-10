import type { Prisma, Candidate, Field } from '@prisma/client'
import { CandidateStatus, CandidateKind } from '@prisma/client'

import { BaseRepository } from './base.repository'

type CandidatePayload = {
  slug: string
  field: Field
  title: string
  description: string
  acceptanceCriteria: string
  context?: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput
  adoWorkItemId?: string
  kind?: 'ADO_WORK_ITEM' | 'AI_SUGGESTION' | 'APPROVED_SUGGESTION'
  clarityScore?: number
  clarityHash?: string | null
  clarityReport?: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput
  clarityUpdatedAt?: Date | null
  sourceCandidateId?: string | null
}

type CandidateUpdate = {
  title?: string
  description?: string
  acceptanceCriteria?: string
  context?: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput
  field?: Field
  status?: CandidateStatus
  clarityScore?: number | null
  clarityHash?: string | null
  clarityReport?: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput
  clarityUpdatedAt?: Date | null
  sourceCandidateId?: string | null
  approvalCount?: number | { increment: number }
  approvalReached?: boolean
  kind?: CandidateKind
}

type CandidateUpsertPayload = {
  slug: string
  field: Field
  title: string
  description: string
  acceptanceCriteria: string
  context?: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput
  kind?: 'ADO_WORK_ITEM' | 'AI_SUGGESTION' | 'APPROVED_SUGGESTION'
  clarityScore?: number
  clarityHash?: string | null
  clarityReport?: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput
  clarityUpdatedAt?: Date | null
  sourceCandidateId?: string | null
}

export class CandidateRepository extends BaseRepository {
  /**
   * Gets the next pending candidate for review
   * Prioritizes: ADO work items → AI suggestions → Other candidates
   */
  async getNextPending(): Promise<Candidate | null> {
    return this.execute(async () => {
      // First try ADO work items (highest priority)
      let candidate = await this.prisma!.candidate.findFirst({
        where: {
          status: CandidateStatus.PENDING,
          adoWorkItemId: { not: null },
        },
        orderBy: { updatedAt: 'asc' },
      })

      // Then try AI-generated suggestions
      if (!candidate) {
        candidate = await this.prisma!.candidate.findFirst({
          where: {
            status: CandidateStatus.PENDING,
            kind: 'AI_SUGGESTION',
          },
          orderBy: { updatedAt: 'asc' },
        })
      }

      // Finally fallback to any other pending candidate
      if (!candidate) {
        candidate = await this.prisma!.candidate.findFirst({
          where: { status: CandidateStatus.PENDING },
          orderBy: { updatedAt: 'asc' },
        })
      }

      return candidate
    })
  }

  /**
   * Gets a candidate by ID
   */
  async findById(id: string): Promise<Candidate | null> {
    return this.execute(async () => {
      return await this.prisma!.candidate.findUnique({
        where: { id },
      })
    })
  }

  /**
   * Finds a candidate by ADO work item ID
   */
  async findByAdoWorkItemId(adoWorkItemId: string): Promise<Candidate | null> {
    return this.execute(async () => {
      return await this.prisma!.candidate.findUnique({
        where: { adoWorkItemId },
      })
    })
  }

  /**
   * Creates a new candidate
   */
  async create(data: CandidatePayload): Promise<Candidate> {
    return this.execute(async () => {
      return await this.prisma!.candidate.create({
        data: {
          slug: data.slug,
          field: data.field,
          title: data.title,
          description: data.description,
          acceptanceCriteria: data.acceptanceCriteria,
          context: data.context,
          adoWorkItemId: data.adoWorkItemId,
          kind: data.kind,
          clarityScore: data.clarityScore,
          clarityHash: data.clarityHash ?? null,
          clarityReport: data.clarityReport,
          clarityUpdatedAt: data.clarityUpdatedAt ?? null,
          sourceCandidateId: data.sourceCandidateId ?? null,
          status: CandidateStatus.PENDING,
        },
      })
    })
  }

  /**
   * Updates an existing candidate
   */
  async update(
    id: string,
    data: CandidateUpdate,
  ): Promise<Candidate> {
    return this.execute(async () => {
      return await this.prisma!.candidate.update({
        where: { id },
        data,
      })
    })
  }

  /**
   * Updates candidate status
   */
  async updateStatus(id: string, status: CandidateStatus): Promise<Candidate> {
    return this.execute(async () => {
      return await this.prisma!.candidate.update({
        where: { id },
        data: { status },
      })
    })
  }

  /**
   * Upserts a candidate (create or update based on adoWorkItemId)
   */
  async upsertByAdoWorkItemId(
    adoWorkItemId: string,
    data: CandidateUpsertPayload,
  ): Promise<Candidate> {
    return this.execute(async () => {
      return await this.prisma!.candidate.upsert({
        where: { adoWorkItemId },
        create: {
          slug: data.slug,
          field: data.field,
          title: data.title,
          description: data.description,
          acceptanceCriteria: data.acceptanceCriteria,
          context: data.context,
          adoWorkItemId,
          kind: data.kind,
          clarityScore: data.clarityScore,
          clarityHash: data.clarityHash ?? null,
          clarityReport: data.clarityReport,
          clarityUpdatedAt: data.clarityUpdatedAt ?? null,
          sourceCandidateId: data.sourceCandidateId ?? null,
          status: CandidateStatus.PENDING,
        },
        update: {
          title: data.title,
          description: data.description,
          acceptanceCriteria: data.acceptanceCriteria,
          context: data.context,
          field: data.field,
          clarityScore: data.clarityScore,
          clarityHash: data.clarityHash ?? null,
          clarityReport: data.clarityReport,
          clarityUpdatedAt: data.clarityUpdatedAt ?? null,
          sourceCandidateId: data.sourceCandidateId ?? null,
        },
      })
    })
  }
}

// Export singleton instance
export const candidateRepository = new CandidateRepository()
