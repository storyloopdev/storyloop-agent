import type { Database } from '@/lib/db/database.types'
import {
  getStatsByType,
  listAgentsByType,
  updateConfigByType,
  markStaleAsOffline,
} from '@/lib/db/queries/agents'
import {
  getQueueMetricsByType,
  getRecentJobsByType,
  getFailedJobsByType,
  countByTypeAndStatus,
  purgeCompletedJobsByType,
  retryFailedJobsByType,
  enqueueJob,
} from '@/lib/db/queries/background-jobs'

type AgentType = Database['public']['Tables']['agents']['Row']['type']
type BackgroundJobType = Database['public']['Tables']['background_jobs']['Row']['type']

export class AgentManagementService {
  /**
   * Get comprehensive dashboard stats for all agent types
   */
  async getDashboardStats() {
    const [agentStats, queueMetrics] = await Promise.all([
      getStatsByType(),
      getQueueMetricsByType(),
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
      const jobType = agentStat.type
      const queueMetric = (queueMetrics as Record<string, typeof defaultQueue>)[jobType] ?? { ...defaultQueue }

      statsByType.set(agentStat.type, {
        ...agentStat,
        queue: queueMetric,
      })
    })

    // Show all agent types that have registered or have jobs in the queue
    const allTypes = Array.from(
      new Set<AgentType>([...agentStats.map((stat) => stat.type)]),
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
        queue: (queueMetrics as Record<string, typeof defaultQueue>)[type] ?? { ...defaultQueue },
      }
    })
  }

  /**
   * Get detailed stats for a specific agent type
   */
  async getAgentTypeDetails(type: AgentType) {
    const [agents, queueMetrics, recentJobs, failedJobs] = await Promise.all([
      listAgentsByType(type),
      getQueueMetricsByType(),
      getRecentJobsByType(type as unknown as BackgroundJobType, 20),
      getFailedJobsByType(type as unknown as BackgroundJobType, 10),
    ])

    const jobType = type as unknown as BackgroundJobType
    const queue = (queueMetrics as any)[jobType] ?? {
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
    const updated = await updateConfigByType(type, {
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
    const updated = await updateConfigByType(type, {
      enabled: false,
    })

    return {
      success: true,
      agentsUpdated: updated,
      message: `Disabled ${updated} agent(s) of type ${type}`,
    }
  }


  /**
   * Trigger a manual job run for an agent type (workspace-scoped)
   */
  async triggerAgentRun(
    type: AgentType,
    workspaceId: string,
    payload?: Record<string, unknown>,
  ) {
    const jobType = type as unknown as BackgroundJobType

    const job = await enqueueJob({
      jobType: jobType as any, // Type assertion for dynamic agent triggering
      payload: payload as any,
      workspaceId,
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
    const retriedCount = await retryFailedJobsByType(jobType)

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
    const completedCount = await countByTypeAndStatus(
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

    const purgedCount = await purgeCompletedJobsByType(jobType)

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
    const metrics = await getQueueMetricsByType()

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
    const markedCount = await markStaleAsOffline(staleThresholdMs)

    return {
      success: true,
      markedCount,
      message: `Marked ${markedCount} stale agent(s) as offline`,
    }
  }
}

export const agentManagementService = new AgentManagementService()
