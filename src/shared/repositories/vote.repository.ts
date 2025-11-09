import { Vote, VoteResolution } from '@prisma/client'

import { BaseRepository } from './base.repository'

export class VoteRepository extends BaseRepository {
  /**
   * Creates a new vote
   */
  async create(data: {
    candidateId: string
    resolution: VoteResolution
    reviewerId?: string
  }): Promise<Vote> {
    return this.execute(async () => {
      return await this.prisma!.vote.create({
        data,
      })
    })
  }

  /**
   * Gets all votes for a candidate
   */
  async findByCandidate(candidateId: string): Promise<Vote[]> {
    return this.execute(async () => {
      return await this.prisma!.vote.findMany({
        where: { candidateId },
        orderBy: { createdAt: 'desc' },
      })
    })
  }

  /**
   * Gets vote statistics for a candidate
   */
  async getStatsByCandidate(candidateId: string): Promise<{
    total: number
    yes: number
    no: number
  }> {
    return this.execute(async () => {
      const votes = await this.findByCandidate(candidateId)

      return {
        total: votes.length,
        yes: votes.filter(v => v.resolution === 'YES').length,
        no: votes.filter(v => v.resolution === 'NO').length,
      }
    })
  }
}

// Export singleton instance
export const voteRepository = new VoteRepository()
