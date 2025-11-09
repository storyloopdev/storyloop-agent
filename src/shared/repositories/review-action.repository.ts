import { Prisma, type VoteResolution } from '@prisma/client'

import { BaseRepository } from './base.repository'

export class ReviewActionRepository extends BaseRepository {
  async create(data: {
    candidateId: string
    reviewerId?: string | null
    resolution: VoteResolution
    clarityScore?: number | null
    clarityReport?: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput
  }) {
    return this.execute(async () => {
      return this.prisma!.reviewAction.create({
        data: {
          candidateId: data.candidateId,
          reviewerId: data.reviewerId ?? null,
          resolution: data.resolution,
          clarityScore: data.clarityScore ?? null,
          clarityReport: data.clarityReport ?? Prisma.JsonNull,
        },
      })
    })
  }
}

export const reviewActionRepository = new ReviewActionRepository()

