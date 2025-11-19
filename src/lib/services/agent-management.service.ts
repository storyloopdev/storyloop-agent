import {
  registerAgent,
  getAgentKeys,
  rotateAgentKey,
  disableAgentKey,
  enableAgentKey,
  revokeAgentKey,
  getActiveAgent,
} from '@/lib/db/queries/agent-keys'

import {
  getAgentConfig,
  upsertAgentConfig,
  updateEnabledTaskTypes,
  updatePollingIntervals,
  updateRateLimits,
} from '@/lib/db/queries/agent-configs'

import {
  getAgentSignals,
  getLatestHeartbeat,
  checkStaleAgents,
  searchAgentLogs,
  getAgentActivitySummary,
} from '@/lib/db/queries/agent-signals'

import {
  createAgentTask,
  getPendingTasks,
  getTaskStatistics,
  getRecentTasks,
  retryFailedTasks,
  cancelPendingTasks,
  createAdoSyncTask,
  createClaritySuggestionTask,
  createConsensusEvaluationTask,
} from '@/lib/db/queries/agent-tasks'

import type {
  AgentKey,
  AgentTaskType,
  RegisterAgentRequest,
  RegisterAgentResponse,
  AgentStatus,
} from '@/lib/db/types/agent.types'

/**
 * Service for managing agents and their configuration
 */
export class AgentManagementService {
  /**
   * Register a new agent for a workspace
   */
  async registerNewAgent(
    workspaceId: string,
    userId: string,
    name?: string,
    expiresInDays?: number
  ): Promise<RegisterAgentResponse> {
    const request: RegisterAgentRequest = {
      workspace_id: workspaceId,
      name,
      expires_in_days: expiresInDays,
    }

    return registerAgent(request, userId)
  }

  /**
   * Get agent status for a workspace
   */
  async getAgentStatus(workspaceId: string): Promise<{
    status: AgentStatus
    lastHeartbeat: string | null
    agent: AgentKey | null
  }> {
    const agent = await getActiveAgent(workspaceId)

    if (!agent) {
      return {
        status: 'not_installed',
        lastHeartbeat: null,
        agent: null,
      }
    }

    const heartbeat = await getLatestHeartbeat(workspaceId)

    if (!heartbeat) {
      return {
        status: 'offline',
        lastHeartbeat: null,
        agent,
      }
    }

    const lastHeartbeatTime = new Date(heartbeat.received_at)
    const now = new Date()
    const elapsedMinutes = (now.getTime() - lastHeartbeatTime.getTime()) / 60000

    let status: AgentStatus
    if (elapsedMinutes < 2) {
      status = 'online'
    } else if (elapsedMinutes < 5) {
      status = 'warning'
    } else {
      status = 'offline'
    }

    return {
      status,
      lastHeartbeat: heartbeat.received_at,
      agent,
    }
  }

  /**
   * Get agent dashboard statistics
   */
  async getAgentDashboard(workspaceId: string): Promise<{
    agent: AgentKey | null
    status: AgentStatus
    lastHeartbeat: string | null
    taskStats: {
      pending: number
      running: number
      completed: number
      failed: number
      total: number
    }
    activitySummary: {
      total_signals: number
      heartbeats: number
      tasks_started: number
      tasks_completed: number
      tasks_failed: number
      errors: number
      last_activity: string | null
    }
    recentTasks: any[]
  }> {
    const [
      agentStatus,
      taskStats,
      activitySummary,
      recentTasks,
    ] = await Promise.all([
      this.getAgentStatus(workspaceId),
      getTaskStatistics(workspaceId),
      getAgentActivitySummary(workspaceId, 24),
      getRecentTasks(workspaceId, 10),
    ])

    return {
      agent: agentStatus.agent,
      status: agentStatus.status,
      lastHeartbeat: agentStatus.lastHeartbeat,
      taskStats,
      activitySummary,
      recentTasks,
    }
  }

  /**
   * Trigger a manual task
   */
  async triggerManualTask(
    workspaceId: string,
    taskType: AgentTaskType,
    triggeredBy: string
  ): Promise<string> {
    let task

    switch (taskType) {
      case 'ado_sync':
        task = await createAdoSyncTask(workspaceId, {
          triggered_by: 'manual',
        })
        break

      case 'clarity_suggestion':
        // For manual trigger, we need to specify which candidate
        throw new Error('Clarity suggestion requires a candidate_id')

      case 'consensus_evaluation':
        // For manual trigger, check all candidates
        task = await createAgentTask(workspaceId, 'consensus_evaluation', {
          check_all: true,
          triggered_by: triggeredBy,
        })
        break

      default:
        throw new Error(`Unknown task type: ${taskType}`)
    }

    return task.id
  }

  /**
   * Retry all failed tasks of a specific type
   */
  async retryFailedTasksForType(
    workspaceId: string,
    taskType?: AgentTaskType
  ): Promise<number> {
    return retryFailedTasks(workspaceId, taskType)
  }

  /**
   * Cancel all pending tasks of a specific type
   */
  async cancelPendingTasksForType(
    workspaceId: string,
    taskType?: AgentTaskType
  ): Promise<number> {
    return cancelPendingTasks(workspaceId, taskType)
  }

  /**
   * Rotate agent API key
   */
  async rotateKey(
    workspaceId: string,
    userId: string
  ): Promise<{ apiKey: string; keyPrefix: string }> {
    const agent = await getActiveAgent(workspaceId)

    if (!agent) {
      throw new Error('No active agent found')
    }

    const result = await rotateAgentKey(agent.id, workspaceId, userId)

    return {
      apiKey: result.api_key,
      keyPrefix: result.key_prefix,
    }
  }

  /**
   * Enable or disable an agent
   */
  async setAgentEnabled(
    workspaceId: string,
    enabled: boolean
  ): Promise<void> {
    const agent = await getActiveAgent(workspaceId)

    if (!agent) {
      throw new Error('No active agent found')
    }

    if (enabled) {
      await enableAgentKey(agent.id, workspaceId)
    } else {
      await disableAgentKey(agent.id, workspaceId)
    }
  }

  /**
   * Revoke an agent permanently
   */
  async revokeAgent(
    workspaceId: string,
    userId: string
  ): Promise<void> {
    const agent = await getActiveAgent(workspaceId)

    if (!agent) {
      throw new Error('No active agent found')
    }

    await revokeAgentKey(agent.id, workspaceId, userId)
  }

  /**
   * Update agent configuration
   */
  async updateAgentConfiguration(
    workspaceId: string,
    userId: string,
    updates: {
      enabledTaskTypes?: AgentTaskType[]
      pollIntervalMs?: number
      heartbeatIntervalMs?: number
      maxConcurrentTasks?: number
      maxAdoSyncsPerHour?: number
      maxClarityRequestsPerHour?: number
      maxOpenaiTokensPerHour?: number
    }
  ): Promise<void> {
    const config: any = {}

    if (updates.enabledTaskTypes !== undefined) {
      config.enabled_task_types = updates.enabledTaskTypes
    }

    if (updates.pollIntervalMs !== undefined) {
      config.poll_interval_ms = updates.pollIntervalMs
    }

    if (updates.heartbeatIntervalMs !== undefined) {
      config.heartbeat_interval_ms = updates.heartbeatIntervalMs
    }

    if (updates.maxConcurrentTasks !== undefined) {
      config.max_concurrent_tasks = updates.maxConcurrentTasks
    }

    if (updates.maxAdoSyncsPerHour !== undefined) {
      config.max_ado_syncs_per_hour = updates.maxAdoSyncsPerHour
    }

    if (updates.maxClarityRequestsPerHour !== undefined) {
      config.max_clarity_requests_per_hour = updates.maxClarityRequestsPerHour
    }

    if (updates.maxOpenaiTokensPerHour !== undefined) {
      config.max_openai_tokens_per_hour = updates.maxOpenaiTokensPerHour
    }

    await upsertAgentConfig(workspaceId, config, userId)
  }

  /**
   * Get agent logs
   */
  async getAgentLogs(
    workspaceId: string,
    options?: {
      searchQuery?: string
      severity?: 'debug' | 'info' | 'warn' | 'error'
      limit?: number
      offset?: number
    }
  ): Promise<{ logs: any[]; total: number }> {
    if (options?.searchQuery) {
      return searchAgentLogs(
        workspaceId,
        options.searchQuery,
        {
          severity: options.severity,
          limit: options.limit,
          offset: options.offset,
        }
      )
    }

    const result = await getAgentSignals(workspaceId, {
      signal_type: 'log',
      severity: options?.severity,
      limit: options?.limit,
      offset: options?.offset,
    })

    return {
      logs: result.signals,
      total: result.total,
    }
  }

  /**
   * Check and update stale agents across all workspaces
   */
  async checkAndUpdateStaleAgents(): Promise<string[]> {
    return checkStaleAgents()
  }

  /**
   * Get installation instructions for different platforms
   */
  getInstallationInstructions(apiKey: string): {
    shell: string
    powershell: string
    docker: string
    manual: string
  } {
    return {
      shell: `curl -fsSL https://adno.dev/install.sh | bash -s -- --api-key ${apiKey}`,
      powershell: `iwr https://adno.dev/install.ps1 -useb | iex -ApiKey ${apiKey}`,
      docker: `docker run -d \\
  --name adno-agent \\
  --restart unless-stopped \\
  -e ADNO_API_KEY=${apiKey} \\
  -e ADNO_API_URL=https://app.adno.dev \\
  -e ADO_PAT_TOKEN=\${ADO_PAT_TOKEN} \\
  -e CLARITY_API_KEY=\${CLARITY_API_KEY} \\
  ghcr.io/adno/agent:latest`,
      manual: `# Download agent binary
curl -L https://github.com/adno/agent/releases/latest/download/adno-agent-linux-amd64 -o adno-agent
chmod +x adno-agent

# Configure environment
export ADNO_API_KEY=${apiKey}
export ADNO_API_URL=https://app.adno.dev
export ADO_PAT_TOKEN=your-ado-pat
export CLARITY_API_KEY=your-azure-openai-key

# Run agent
./adno-agent`,
    }
  }
}

// Export singleton instance
export const agentManagementService = new AgentManagementService()