import {
  cancelPendingTasks,
  retryFailedTasks,
  getTaskStatistics,
} from '@/lib/db/queries/agent-tasks'

/**
 * Service for server-side queue operations
 * These execute immediately on the server, not via agent tasks
 */
class QueueOperationsService {
  /**
   * Clear all pending tasks for a workspace
   * @returns number of tasks cleared
   */
  async clearPendingQueue(workspaceId: string): Promise<{ cleared: number }> {
    const cleared = await cancelPendingTasks(workspaceId)
    return { cleared }
  }

  /**
   * Retry all failed tasks for a workspace
   * @returns number of tasks retried
   */
  async retryFailedTasks(workspaceId: string): Promise<{ retried: number }> {
    const retried = await retryFailedTasks(workspaceId)
    return { retried }
  }

  /**
   * Get queue statistics for display
   */
  async getQueueStats(workspaceId: string) {
    return getTaskStatistics(workspaceId)
  }
}

export const queueOperationsService = new QueueOperationsService()
