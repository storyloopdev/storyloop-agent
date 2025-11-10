import { PointEvent, PointEventType, Prisma } from '@prisma/client'

import { BaseRepository } from './base.repository'

export interface PointEventCreateInput {
  userId: string
  pointValue: number
  eventType: PointEventType
  sourceCandidateId?: string
  metadata?: Prisma.JsonValue
}

export interface LeaderboardEntry {
  userId: string
  userName: string | null
  userEmail: string
  totalPoints: number
  eventsCount: number
}

export interface UserPointSummary {
  totalPoints: number
  recentEvents: PointEvent[]
}

export class PointEventRepository extends BaseRepository {
  /**
   * Award points to a user (idempotent via unique constraint)
   * Returns the created event or null if it already exists
   */
  async awardPoints(data: PointEventCreateInput): Promise<PointEvent | null> {
    return this.execute(async () => {
      try {
        const pointEvent = await this.prisma!.pointEvent.create({
          data: {
            userId: data.userId,
            pointValue: data.pointValue,
            eventType: data.eventType,
            sourceCandidateId: data.sourceCandidateId,
            metadata: data.metadata ?? undefined,
          },
        })
        return pointEvent
      } catch (error: any) {
        // Prisma unique constraint violation (P2002)
        if (error.code === 'P2002') {
          return null
        }
        throw error
      }
    })
  }

  /**
   * Get leaderboard for a time period
   */
  async getLeaderboard(options: {
    period?: 'week' | 'month' | 'alltime'
    limit?: number
    offset?: number
  }): Promise<LeaderboardEntry[]> {
    const { period = 'alltime', limit = 100, offset = 0 } = options

    return this.execute(async () => {
      // Calculate date threshold based on period
      let dateThreshold: Date | undefined
      const now = new Date()

      if (period === 'week') {
        dateThreshold = new Date(now)
        dateThreshold.setDate(now.getDate() - 7)
      } else if (period === 'month') {
        dateThreshold = new Date(now)
        dateThreshold.setMonth(now.getMonth() - 1)
      }

      // Use Prisma aggregation with joins
      const results = await this.prisma!.pointEvent.groupBy({
        by: ['userId'],
        where: dateThreshold
          ? {
              awardedAt: {
                gte: dateThreshold,
              },
            }
          : undefined,
        _sum: {
          pointValue: true,
        },
        _count: {
          id: true,
        },
        orderBy: {
          _sum: {
            pointValue: 'desc',
          },
        },
        take: limit,
        skip: offset,
      })

      // Fetch user details
      const userIds = results.map((r) => r.userId)
      const users = await this.prisma!.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, name: true, email: true },
      })

      const userMap = new Map(users.map((u) => [u.id, u]))

      return results.map((result) => {
        const user = userMap.get(result.userId)
        return {
          userId: result.userId,
          userName: user?.name ?? null,
          userEmail: user?.email ?? '',
          totalPoints: result._sum.pointValue ?? 0,
          eventsCount: result._count.id,
        }
      })
    })
  }

  /**
   * Get user's point summary (alltime calculated from events)
   */
  async getUserPointSummary(userId: string, options: { includeRecentEvents?: boolean } = {}): Promise<UserPointSummary> {
    const { includeRecentEvents = true } = options

    return this.execute(async () => {
      // Verify user exists
      const user = await this.prisma!.user.findUnique({
        where: { id: userId },
      })

      if (!user) {
        throw new Error(`User not found: ${userId}`)
      }

      // Calculate total points from events
      const totalPointsResult = await this.prisma!.pointEvent.aggregate({
        where: { userId },
        _sum: { pointValue: true },
      })

      let recentEvents: PointEvent[] = []
      if (includeRecentEvents) {
        recentEvents = await this.prisma!.pointEvent.findMany({
          where: { userId },
          orderBy: { awardedAt: 'desc' },
          take: 20,
        })
      }

      return {
        totalPoints: totalPointsResult._sum.pointValue ?? 0,
        recentEvents,
      }
    })
  }

  /**
   * Get points awarded for a specific candidate
   */
  async getPointsForCandidate(candidateId: string): Promise<PointEvent[]> {
    return this.execute(async () => {
      return await this.prisma!.pointEvent.findMany({
        where: { sourceCandidateId: candidateId },
        include: {
          user: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { awardedAt: 'asc' },
      })
    })
  }

  /**
   * Check if points were already awarded (idempotency check)
   */
  async hasAwardedPoints(userId: string, candidateId: string, eventType: PointEventType): Promise<boolean> {
    return this.execute(async () => {
      const existing = await this.prisma!.pointEvent.findUnique({
        where: {
          sourceCandidateId_eventType_userId: {
            sourceCandidateId: candidateId,
            eventType,
            userId,
          },
        },
      })
      return !!existing
    })
  }

  /**
   * Get total points awarded across all users
   */
  async getTotalPointsAwarded(): Promise<number> {
    return this.execute(async () => {
      const result = await this.prisma!.pointEvent.aggregate({
        _sum: {
          pointValue: true,
        },
      })
      return result._sum.pointValue ?? 0
    })
  }

  /**
   * Get point event statistics
   */
  async getStatistics(): Promise<{
    totalEvents: number
    totalPoints: number
    uniqueUsers: number
    eventsByType: Record<PointEventType, number>
  }> {
    return this.execute(async () => {
      const [totalEvents, totalPointsResult, uniqueUsers, eventsByType] = await Promise.all([
        this.prisma!.pointEvent.count(),
        this.prisma!.pointEvent.aggregate({ _sum: { pointValue: true } }),
        this.prisma!.pointEvent.findMany({ distinct: ['userId'], select: { userId: true } }),
        this.prisma!.pointEvent.groupBy({
          by: ['eventType'],
          _count: { id: true },
        }),
      ])

      const eventTypeMap: Record<PointEventType, number> = {
        CLARITY_VOTE: 0,
        SUGGESTION_APPROVED: 0,
        FIRST_APPROVAL: 0,
      }

      eventsByType.forEach((group) => {
        eventTypeMap[group.eventType] = group._count.id
      })

      return {
        totalEvents,
        totalPoints: totalPointsResult._sum.pointValue ?? 0,
        uniqueUsers: uniqueUsers.length,
        eventsByType: eventTypeMap,
      }
    })
  }
}

// Export singleton instance
export const pointEventRepository = new PointEventRepository()
