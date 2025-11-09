import type { Agent, AgentStatus, AgentType, Prisma } from '@prisma/client'

import { BaseRepository } from './base.repository'

export class AgentRepository extends BaseRepository {
  /**
   * Register a new agent or update existing agent on startup
   */
  async register(
    workerId: string,
    type: AgentType,
    metadata?: Prisma.InputJsonValue,
  ): Promise<Agent> {
    return this.execute(async () => {
      return this.prisma.agent.upsert({
        where: { workerId },
        create: {
          workerId,
          type,
          status: 'IDLE',
          metadata: metadata ?? undefined,
          lastHeartbeatAt: new Date(),
        },
        update: {
          type,
          status: 'IDLE',
          metadata: metadata ?? undefined,
          lastHeartbeatAt: new Date(),
          startedAt: new Date(),
          // Reset counters on restart
          jobsProcessed: 0,
          jobsSucceeded: 0,
          jobsFailed: 0,
          avgProcessingMs: null,
        },
      })
    })
  }

  /**
   * Update agent heartbeat and status
   */
  async updateHeartbeat(workerId: string, status: AgentStatus): Promise<Agent> {
    return this.execute(async () => {
      return this.prisma.agent.update({
        where: { workerId },
        data: {
          status,
          lastHeartbeatAt: new Date(),
        },
      })
    })
  }

  /**
   * Record when an agent starts processing a job
   */
  async recordJobStart(workerId: string): Promise<void> {
    await this.execute(async () => {
      await this.prisma.agent.update({
        where: { workerId },
        data: {
          status: 'PROCESSING',
          lastHeartbeatAt: new Date(),
        },
      })
    })
  }

  /**
   * Record job completion and update statistics
   */
  async recordJobComplete(
    workerId: string,
    success: boolean,
    durationMs: number,
  ): Promise<void> {
    await this.execute(async () => {
      const agent = await this.prisma.agent.findUnique({
        where: { workerId },
      })

      if (!agent) {
        throw new Error(`Agent ${workerId} not found`)
      }

      // Calculate new average processing time using incremental mean
      const totalJobs = agent.jobsProcessed
      const oldAvg = agent.avgProcessingMs ?? 0
      const newAvg = totalJobs === 0
        ? durationMs
        : (oldAvg * totalJobs + durationMs) / (totalJobs + 1)

      await this.prisma.agent.update({
        where: { workerId },
        data: {
          status: 'IDLE',
          lastHeartbeatAt: new Date(),
          jobsProcessed: { increment: 1 },
          jobsSucceeded: success ? { increment: 1 } : undefined,
          jobsFailed: success ? undefined : { increment: 1 },
          avgProcessingMs: newAvg,
        },
      })
    })
  }

  /**
   * Find an agent by its worker ID
   */
  async findByWorkerId(workerId: string): Promise<Agent | null> {
    return this.execute(async () => {
      return this.prisma.agent.findUnique({
        where: { workerId },
      })
    })
  }

  /**
   * Find all active agents (heartbeat within threshold)
   */
  async findAllActive(staleThresholdMs: number = 60000): Promise<Agent[]> {
    return this.execute(async () => {
      const cutoff = new Date(Date.now() - staleThresholdMs)

      return this.prisma.agent.findMany({
        where: {
          lastHeartbeatAt: {
            gte: cutoff,
          },
          status: {
            not: 'OFFLINE',
          },
        },
        orderBy: [
          { status: 'asc' }, // IDLE before PROCESSING
          { lastHeartbeatAt: 'desc' },
        ],
      })
    })
  }

  /**
   * Find all agents (active and offline)
   */
  async findAll(): Promise<Agent[]> {
    return this.execute(async () => {
      return this.prisma.agent.findMany({
        orderBy: [
          { status: 'asc' },
          { lastHeartbeatAt: 'desc' },
        ],
      })
    })
  }

  /**
   * Mark stale agents as OFFLINE
   * Returns count of agents marked offline
   */
  async markStaleAsOffline(staleThresholdMs: number = 60000): Promise<number> {
    return this.execute(async () => {
      const cutoff = new Date(Date.now() - staleThresholdMs)

      const result = await this.prisma.agent.updateMany({
        where: {
          lastHeartbeatAt: {
            lt: cutoff,
          },
          status: {
            not: 'OFFLINE',
          },
        },
        data: {
          status: 'OFFLINE',
        },
      })

      return result.count
    })
  }

  /**
   * Deregister an agent (mark as offline)
   */
  async deregister(workerId: string): Promise<void> {
    await this.execute(async () => {
      await this.prisma.agent.update({
        where: { workerId },
        data: {
          status: 'OFFLINE',
          lastHeartbeatAt: new Date(),
        },
      })
    })
  }

  /**
   * Find all agents of a specific type
   */
  async findByType(
    type: AgentType,
    staleThresholdMs: number = 60000,
  ): Promise<Agent[]> {
    return this.execute(async () => {
      const cutoff = new Date(Date.now() - staleThresholdMs)

      return this.prisma.agent.findMany({
        where: {
          type,
          lastHeartbeatAt: {
            gte: cutoff,
          },
          status: {
            not: 'OFFLINE',
          },
        },
        orderBy: [
          { status: 'asc' },
          { lastHeartbeatAt: 'desc' },
        ],
      })
    })
  }

  /**
   * Update agent configuration (enabled)
   */
  async updateConfig(
    workerId: string,
    config: {
      enabled?: boolean
    },
  ): Promise<Agent> {
    return this.execute(async () => {
      return this.prisma.agent.update({
        where: { workerId },
        data: config,
      })
    })
  }

  /**
   * Update agent configuration by type (affects all agents of this type)
   */
  async updateConfigByType(
    type: AgentType,
    config: {
      enabled?: boolean
    },
  ): Promise<number> {
    return this.execute(async () => {
      const result = await this.prisma.agent.updateMany({
        where: { type },
        data: config,
      })
      return result.count
    })
  }

  /**
   * Get statistics grouped by agent type
   */
  async getStatsByType(): Promise<
    Array<{
      type: AgentType
      enabled: boolean
      totalAgents: number
      activeAgents: number
      processingAgents: number
      offlineAgents: number
      totalJobsProcessed: number
      totalJobsSucceeded: number
      totalJobsFailed: number
      avgProcessingMs: number | null
      lastHeartbeatAt: Date | null
    }>
  > {
    return this.execute(async () => {
      // Get all unique agent types with their configs
      const agents = await this.prisma.agent.findMany({
        orderBy: { type: 'asc' },
      })

      // Group by type
      const typeGroups = agents.reduce(
        (acc, agent) => {
          if (!acc[agent.type]) {
            acc[agent.type] = []
          }
          acc[agent.type].push(agent)
          return acc
        },
        {} as Record<AgentType, Agent[]>,
      )

      // Calculate stats for each type
      const stats = Object.entries(typeGroups).map(([type, typeAgents]) => {
        const staleThreshold = Date.now() - 60000 // 60 seconds
        const activeAgents = typeAgents.filter(
          (a) =>
            a.lastHeartbeatAt &&
            a.lastHeartbeatAt.getTime() > staleThreshold &&
            a.status !== 'OFFLINE',
        )

        const processingAgents = activeAgents.filter(
          (a) => a.status === 'PROCESSING',
        )

        const offlineAgents = typeAgents.filter(
          (a) =>
            !a.lastHeartbeatAt ||
            a.lastHeartbeatAt.getTime() <= staleThreshold ||
            a.status === 'OFFLINE',
        )

        const totalJobsProcessed = typeAgents.reduce(
          (sum, a) => sum + a.jobsProcessed,
          0,
        )
        const totalJobsSucceeded = typeAgents.reduce(
          (sum, a) => sum + a.jobsSucceeded,
          0,
        )
        const totalJobsFailed = typeAgents.reduce(
          (sum, a) => sum + a.jobsFailed,
          0,
        )

        // Calculate weighted average processing time
        const totalProcessingTime = typeAgents.reduce((sum, a) => {
          return sum + (a.avgProcessingMs ?? 0) * a.jobsProcessed
        }, 0)
        const avgProcessingMs =
          totalJobsProcessed > 0 ? totalProcessingTime / totalJobsProcessed : null

        // Get most recent heartbeat
        const lastHeartbeat = typeAgents.reduce(
          (latest, a) => {
            if (!a.lastHeartbeatAt) return latest
            if (!latest || a.lastHeartbeatAt > latest) {
              return a.lastHeartbeatAt
            }
            return latest
          },
          null as Date | null,
        )

        // Use config from first agent of this type (they should all match)
        const firstAgent = typeAgents[0]

        return {
          type: type as AgentType,
          enabled: firstAgent.enabled,
          totalAgents: typeAgents.length,
          activeAgents: activeAgents.length,
          processingAgents: processingAgents.length,
          offlineAgents: offlineAgents.length,
          totalJobsProcessed,
          totalJobsSucceeded,
          totalJobsFailed,
          avgProcessingMs,
          lastHeartbeatAt: lastHeartbeat,
        }
      })

      return stats
    })
  }

  /**
   * Get aggregate statistics across all agents
   */
  async getAggregateStats(): Promise<{
    totalAgents: number
    activeAgents: number
    processingAgents: number
    offlineAgents: number
    totalJobsProcessed: number
    totalJobsSucceeded: number
    totalJobsFailed: number
  }> {
    return this.execute(async () => {
      const [totalCount, activeCount, processingCount, offlineCount, aggregates] =
        await Promise.all([
          this.prisma.agent.count(),
          this.prisma.agent.count({
            where: { status: 'IDLE' },
          }),
          this.prisma.agent.count({
            where: { status: 'PROCESSING' },
          }),
          this.prisma.agent.count({
            where: { status: 'OFFLINE' },
          }),
          this.prisma.agent.aggregate({
            _sum: {
              jobsProcessed: true,
              jobsSucceeded: true,
              jobsFailed: true,
            },
          }),
        ])

      return {
        totalAgents: totalCount,
        activeAgents: activeCount,
        processingAgents: processingCount,
        offlineAgents: offlineCount,
        totalJobsProcessed: aggregates._sum.jobsProcessed ?? 0,
        totalJobsSucceeded: aggregates._sum.jobsSucceeded ?? 0,
        totalJobsFailed: aggregates._sum.jobsFailed ?? 0,
      }
    })
  }
}

export const agentRepository = new AgentRepository()
