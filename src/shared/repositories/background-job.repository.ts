import { BackgroundJobStatus, BackgroundJobType, Prisma } from '@prisma/client'

import { BaseRepository } from './base.repository'

export class BackgroundJobRepository extends BaseRepository {
  async enqueueJob(data: {
    type: BackgroundJobType
    payload?: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput
    runAt?: Date
    maxAttempts?: number
    uniqueKey?: string
  }) {
    return this.execute(async () => {
      try {
        return await this.prisma!.backgroundJob.create({
          data: {
            type: data.type,
            payload: data.payload ?? Prisma.JsonNull,
            runAt: data.runAt ?? new Date(),
            maxAttempts: data.maxAttempts ?? 3,
            uniqueKey: data.uniqueKey,
          },
        })
      } catch (error: any) {
        // If unique constraint violation, return existing job
        if (error.code === 'P2002' && data.uniqueKey) {
          return await this.prisma!.backgroundJob.findUnique({
            where: { uniqueKey: data.uniqueKey },
          })
        }
        throw error
      }
    })
  }

  async claimNextPending(types?: BackgroundJobType[]) {
    return this.execute(async () => {
      return this.prisma!.$transaction(async (tx) => {
        const job = await tx.backgroundJob.findFirst({
          where: {
            status: BackgroundJobStatus.PENDING,
            runAt: { lte: new Date() },
            ...(types && types.length > 0 ? { type: { in: types } } : {}),
          },
          orderBy: { runAt: 'asc' },
        })

        if (!job) {
          return null
        }

        const updated = await tx.backgroundJob.updateMany({
          where: {
            id: job.id,
            status: BackgroundJobStatus.PENDING,
          },
          data: {
            status: BackgroundJobStatus.RUNNING,
            attempts: { increment: 1 },
            updatedAt: new Date(),
          },
        })

        if (updated.count === 0) {
          return null
        }

        return tx.backgroundJob.findUnique({ where: { id: job.id } })
      })
    })
  }

  async updateStatus(
    id: string,
    status: BackgroundJobStatus,
    updates: Partial<{
    lastError: string | null
    processedAt: Date | null
    payload: Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput
    runAt: Date
  }> = {},
  ) {
    return this.execute(async () => {
      return this.prisma!.backgroundJob.update({
        where: { id },
        data: {
          status,
          lastError: updates.lastError ?? null,
          processedAt:
            updates.processedAt ??
            (status === BackgroundJobStatus.COMPLETED ? new Date() : null),
          payload: updates.payload ?? undefined,
          runAt: updates.runAt ?? undefined,
          updatedAt: new Date(),
        },
      })
    })
  }

  async markFailed(id: string, error: string, options: { retryAt?: Date } = {}) {
    return this.execute(async () => {
      return this.prisma!.backgroundJob.update({
        where: { id },
        data: {
          status: options.retryAt ? BackgroundJobStatus.PENDING : BackgroundJobStatus.FAILED,
          lastError: error,
          runAt: options.retryAt ?? undefined,
          processedAt: options.retryAt ? null : new Date(),
          updatedAt: new Date(),
        },
      })
    })
  }

  async markCompleted(id: string) {
    return this.updateStatus(id, BackgroundJobStatus.COMPLETED)
  }

  async findById(id: string) {
    return this.execute(async () => {
      return this.prisma!.backgroundJob.findUnique({ where: { id } })
    })
  }

  async getFailedJobs(limit = 50) {
    return this.execute(async () => {
      return this.prisma!.backgroundJob.findMany({
        where: { status: BackgroundJobStatus.FAILED },
        orderBy: { updatedAt: 'desc' },
        take: limit,
      })
    })
  }

  async getPendingJobCount(types?: BackgroundJobType[]) {
    return this.execute(async () => {
      return this.prisma!.backgroundJob.count({
        where: {
          status: BackgroundJobStatus.PENDING,
          runAt: { lte: new Date() },
          ...(types && types.length > 0 ? { type: { in: types } } : {}),
        },
      })
    })
  }

  async getJobStats() {
    return this.execute(async () => {
      const stats = await this.prisma!.backgroundJob.groupBy({
        by: ['status'],
        _count: { id: true },
      })

      return stats.reduce(
        (acc, stat) => {
          acc[stat.status] = stat._count.id
          return acc
        },
        {} as Record<BackgroundJobStatus, number>,
      )
    })
  }

  /**
   * Get queue metrics grouped by job type and status
   */
  async getQueueMetricsByType() {
    return this.execute(async () => {
      const stats = await this.prisma!.backgroundJob.groupBy({
        by: ['type', 'status'],
        _count: { id: true },
      })

      // Transform into nested structure: type -> status -> count
      const metrics: Record<
        BackgroundJobType,
        Record<BackgroundJobStatus, number>
      > = {} as any

      stats.forEach((stat) => {
        if (!metrics[stat.type]) {
          metrics[stat.type] = {
            PENDING: 0,
            RUNNING: 0,
            COMPLETED: 0,
            FAILED: 0,
          }
        }
        metrics[stat.type][stat.status] = stat._count.id
      })

      return metrics
    })
  }

  /**
   * Count jobs of a specific type and status
   */
  async countByTypeAndStatus(
    type: BackgroundJobType,
    status: BackgroundJobStatus,
  ) {
    return this.execute(async () => {
      return this.prisma!.backgroundJob.count({
        where: { type, status },
      })
    })
  }

  /**
   * Get failed jobs filtered by type
   */
  async getFailedJobsByType(type: BackgroundJobType, limit = 50) {
    return this.execute(async () => {
      return this.prisma!.backgroundJob.findMany({
        where: {
          type,
          status: BackgroundJobStatus.FAILED,
        },
        orderBy: { updatedAt: 'desc' },
        take: limit,
      })
    })
  }

  /**
   * Retry all failed jobs of a specific type
   */
  async retryFailedJobsByType(type: BackgroundJobType) {
    return this.execute(async () => {
      const result = await this.prisma!.backgroundJob.updateMany({
        where: {
          type,
          status: BackgroundJobStatus.FAILED,
        },
        data: {
          status: BackgroundJobStatus.PENDING,
          runAt: new Date(),
          lastError: null,
          processedAt: null,
        },
      })
      return result.count
    })
  }

  /**
   * Purge completed jobs of a specific type
   */
  async purgeCompletedJobsByType(type: BackgroundJobType) {
    return this.execute(async () => {
      const result = await this.prisma!.backgroundJob.deleteMany({
        where: {
          type,
          status: BackgroundJobStatus.COMPLETED,
        },
      })
      return result.count
    })
  }

  /**
   * Get recent jobs by type (for admin monitoring)
   */
  async getRecentJobsByType(type: BackgroundJobType, limit = 20) {
    return this.execute(async () => {
      return this.prisma!.backgroundJob.findMany({
        where: { type },
        orderBy: { updatedAt: 'desc' },
        take: limit,
      })
    })
  }
}

export const backgroundJobRepository = new BackgroundJobRepository()

