import type { AgentType, BackgroundJobType, Prisma } from '@prisma/client'

import { agentRepository } from '../repositories/agent.repository'
import { backgroundJobRepository } from '../repositories/background-job.repository'

const SUPPORTED_AGENT_TYPES: AgentType[] = ['CLARITY_SUGGESTION', 'ADO_SYNC']

export class AgentManagementService {
  /**
   * Get comprehensive dashboard stats for all agent types
   */
  async getDashboardStats() {
    const [agentStats, queueMetrics] = await Promise.all([
      agentRepository.getStatsByType(),
      backgroundJobRepository.getQueueMetricsByType(),
    ])

    const defaultQueue = {
      PENDING: 0,
      RUNNING: 0,
      COMPLETED: 0,
      FAILED: 0,
    }

    const statsByType = new Map<
      AgentType,
      (typeof agentStats)[number] & { queue: typeof defaultQueue }
    >()

    agentStats.forEach((agentStat) => {
      const jobType = agentStat.type as unknown as BackgroundJobType
      const queueMetric = queueMetrics[jobType] ?? { ...defaultQueue }

      statsByType.set(agentStat.type, {
        ...agentStat,
        queue: queueMetric,
      })
    })

    const allTypes = Array.from(
      new Set<AgentType>([...SUPPORTED_AGENT_TYPES, ...agentStats.map((stat) => stat.type)]),
    )

    return allTypes.map((type) => {
      const existing = statsByType.get(type)

      if (existing) {
        return existing
      }

      return {
        type,
        enabled: false,
        desiredConcurrency: 1,
        totalAgents: 0,
        activeAgents: 0,
        processingAgents: 0,
        offlineAgents: 0,
        totalJobsProcessed: 0,
        totalJobsSucceeded: 0,
        totalJobsFailed: 0,
        avgProcessingMs: null,
        lastHeartbeatAt: null,
        queue: queueMetrics[type as unknown as BackgroundJobType] ?? { ...defaultQueue },
      }
    })
  }

  /**
   * Get detailed stats for a specific agent type
   */
  async getAgentTypeDetails(type: AgentType) {
    const [agents, queueMetrics, recentJobs, failedJobs] = await Promise.all([
      agentRepository.findByType(type),
      backgroundJobRepository.getQueueMetricsByType(),
      backgroundJobRepository.getRecentJobsByType(type as unknown as BackgroundJobType, 20),
      backgroundJobRepository.getFailedJobsByType(type as unknown as BackgroundJobType, 10),
    ])

    const jobType = type as unknown as BackgroundJobType
    const queue = queueMetrics[jobType] ?? {
      PENDING: 0,
      RUNNING: 0,
      COMPLETED: 0,
      FAILED: 0,
    }

    return {
      type,
      agents,
      queue,
      recentJobs,
      failedJobs,
    }
  }

  /**
   * Enable an agent type (allows workers to claim jobs)
   */
  async enableAgentType(type: AgentType) {
    const updated = await agentRepository.updateConfigByType(type, {
      enabled: true,
    })

    return {
      success: true,
      agentsUpdated: updated,
      message: `Enabled ${updated} agent(s) of type ${type}`,
    }
  }

  /**
   * Disable an agent type (prevents workers from claiming new jobs)
   */
  async disableAgentType(type: AgentType) {
    const updated = await agentRepository.updateConfigByType(type, {
      enabled: false,
    })

    return {
      success: true,
      agentsUpdated: updated,
      message: `Disabled ${updated} agent(s) of type ${type}`,
    }
  }


  /**
   * Trigger a manual job run for an agent type
   */
  async triggerAgentRun(
    type: AgentType,
    payload?: Record<string, unknown>,
  ) {
    const jobType = type as unknown as BackgroundJobType

    const job = await backgroundJobRepository.enqueueJob({
      type: jobType,
      payload: (payload ?? undefined) as Prisma.InputJsonValue | undefined,
      runAt: new Date(), // Run immediately
    })

    if (!job) {
      return {
        success: false,
        error: `Failed to enqueue job for agent type ${type}`,
      }
    }

    return {
      success: true,
      jobId: job.id,
      message: `Enqueued job ${job.id} for agent type ${type}`,
    }
  }

  /**
   * Retry all failed jobs for an agent type
   */
  async retryFailedJobs(type: AgentType) {
    const jobType = type as unknown as BackgroundJobType
    const retriedCount = await backgroundJobRepository.retryFailedJobsByType(jobType)

    return {
      success: true,
      retriedCount,
      message: `Retried ${retriedCount} failed job(s) for agent type ${type}`,
    }
  }

  /**
   * Purge completed jobs for an agent type (with safety guard)
   */
  async purgeCompletedJobs(type: AgentType) {
    const jobType = type as unknown as BackgroundJobType

    // Get count first for confirmation
    const completedCount = await backgroundJobRepository.countByTypeAndStatus(
      jobType,
      'COMPLETED',
    )

    if (completedCount === 0) {
      return {
        success: true,
        purgedCount: 0,
        message: 'No completed jobs to purge',
      }
    }

    const purgedCount = await backgroundJobRepository.purgeCompletedJobsByType(jobType)

    return {
      success: true,
      purgedCount,
      message: `Purged ${purgedCount} completed job(s) for agent type ${type}`,
    }
  }

  /**
   * Get queue metrics summary across all agent types
   */
  async getQueueSummary() {
    const metrics = await backgroundJobRepository.getQueueMetricsByType()

    const summary = Object.entries(metrics).map(([type, stats]) => ({
      type,
      pending: stats.PENDING,
      running: stats.RUNNING,
      completed: stats.COMPLETED,
      failed: stats.FAILED,
      total: stats.PENDING + stats.RUNNING + stats.COMPLETED + stats.FAILED,
    }))

    return summary
  }

  /**
   * Mark stale agents as offline (housekeeping)
   */
  async markStaleAgentsOffline(staleThresholdMs: number = 60000) {
    const markedCount = await agentRepository.markStaleAsOffline(staleThresholdMs)

    return {
      success: true,
      markedCount,
      message: `Marked ${markedCount} stale agent(s) as offline`,
    }
  }
}

export const agentManagementService = new AgentManagementService()
