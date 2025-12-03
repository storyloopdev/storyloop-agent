import {
  registerAgent,
  getAgentKeys,
  disableAgentKey,
  enableAgentKey,
  revokeAgentKey,
  getActiveAgent,
} from '@/lib/db/queries/agent-keys'

import {
  getAgentConfig,
  upsertAgentConfig,
  updateRateLimits,
} from '@/lib/db/queries/agent-configs'

import {
  getAgentSignals,
  getLatestHeartbeat,
  checkStaleAgents,
  searchAgentLogs,
  getAgentActivitySummary,
  getActivityLineData,
  type ActivityPoint,
} from '@/lib/db/queries/agent-signals'

import { getWorkspaceAgentStatus } from '@/lib/db/queries/workspaces'

import {
  createAgentTask,
  getPendingTasks,
  getTaskStatistics,
  getRecentTasks,
  retryFailedTasks,
  cancelPendingTasks,
  createFetcherTask,
  createSuggestionTask,
  createApplyTask,
  type MetricTimeframe,
} from '@/lib/db/queries/agent-tasks'

import {
  getRecommendedVersion,
  type VersionWithRollout,
} from '@/lib/db/queries/agent-versions'

import type {
  AgentKey,
  AgentTask,
  AgentTaskType,
  RegisterAgentRequest,
  RegisterAgentResponse,
  AgentStatus,
  WorkerSettings,
} from '@/lib/db/types/agent.types'
import { DEFAULT_ACTIVE_SUGGESTION_RULE_IDS } from '@shared/suggestion/rules'

// Default worker settings when none exist
// schedule_interval_ms = how often the worker creates tasks
const DEFAULT_WORKER_SETTINGS: WorkerSettings = {
  fetcher: { enabled: true, schedule_interval_ms: 28800000 },       // 8 hours
  suggestion: { enabled: true, active_rules: DEFAULT_ACTIVE_SUGGESTION_RULE_IDS },
  apply: { enabled: true },
  logger: { enabled: false, log_level: 'info', schedule_interval_ms: 30000 },  // 30 seconds
  maintain: { enabled: false, retention_days: 7, schedule_interval_ms: 21600000 },  // 6 hours
  filter: { enabled: true, exclusion_rules: [] },
}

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
   * Uses workspace.agent_status and workspace.agent_last_heartbeat_at fields
   * which are updated when any heartbeat signal is received
   */
  async getAgentStatus(workspaceId: string): Promise<{
    status: AgentStatus
    lastHeartbeat: string | null
    agent: AgentKey | null
  }> {
    // Fetch both in parallel for performance
    const [agent, workspaceStatus] = await Promise.all([
      getActiveAgent(workspaceId),
      getWorkspaceAgentStatus(workspaceId),
    ])

    // No API key exists - workspace has no agent configured
    if (!agent) {
      return {
        status: 'not_configured',
        lastHeartbeat: null,
        agent: null,
      }
    }

    // API key exists but agent hasn't sent first heartbeat yet
    // Show "awaiting connection" state with polling UI
    if (!workspaceStatus.lastHeartbeatAt) {
      return {
        status: 'awaiting_connection',
        lastHeartbeat: null,
        agent,
      }
    }

    // Determine online/offline based on heartbeat age
    const lastHeartbeatTime = new Date(workspaceStatus.lastHeartbeatAt)
    const now = new Date()
    const elapsedMinutes = (now.getTime() - lastHeartbeatTime.getTime()) / 60000

    let status: AgentStatus
    if (elapsedMinutes < 5) {
      status = 'online'
    } else {
      status = 'offline'
    }

    return {
      status,
      lastHeartbeat: workspaceStatus.lastHeartbeatAt,
      agent,
    }
  }

  /**
   * Get agent dashboard statistics
   * @param workspaceId - The workspace to get dashboard for
   * @param timeframe - Optional timeframe for throughput metrics (completed/failed)
   */
  async getAgentDashboard(workspaceId: string, timeframe?: MetricTimeframe): Promise<{
    agent: AgentKey | null
    status: AgentStatus
    lastHeartbeat: string | null
    workerSettings: WorkerSettings
    agentConfig: {
      heartbeatIntervalMs: number
      taskPollIntervalMs: number
      maxConcurrentTasks: number
    } | null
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
    activityData: ActivityPoint[]
    recentTasks: AgentTask[]
    versionInfo: {
      currentVersion: string | null
      recommendedVersion: VersionWithRollout | null
    }
  }> {
    const [
      agentStatus,
      config,
      taskStats,
      activitySummary,
      activityData,
      recentTasks,
      recommendedVersion,
      latestHeartbeat,
    ] = await Promise.all([
      this.getAgentStatus(workspaceId),
      getAgentConfig(workspaceId),
      getTaskStatistics(workspaceId, timeframe),
      getAgentActivitySummary(workspaceId, 24),
      getActivityLineData(workspaceId, 24),
      getRecentTasks(workspaceId, 10),
      getRecommendedVersion(),
      getLatestHeartbeat(workspaceId),
    ])

    // Merge worker settings with defaults to ensure all workers have settings
    // This handles cases where config has partial settings (e.g., only some workers defined)
    const configSettings: Partial<WorkerSettings> = config?.worker_settings || {}
    const workerSettings: WorkerSettings = {
      fetcher: { ...DEFAULT_WORKER_SETTINGS.fetcher, ...configSettings.fetcher },
      suggestion: { ...DEFAULT_WORKER_SETTINGS.suggestion, ...configSettings.suggestion },
      apply: { ...DEFAULT_WORKER_SETTINGS.apply, ...configSettings.apply },
      logger: { ...DEFAULT_WORKER_SETTINGS.logger, ...configSettings.logger },
      maintain: { ...DEFAULT_WORKER_SETTINGS.maintain, ...configSettings.maintain },
      filter: { ...DEFAULT_WORKER_SETTINGS.filter, ...configSettings.filter },
    }

    // Extract current version from latest heartbeat payload
    const currentVersion = latestHeartbeat?.payload?.version as string | null ?? null

    return {
      agent: agentStatus.agent,
      status: agentStatus.status,
      lastHeartbeat: agentStatus.lastHeartbeat,
      workerSettings,
      agentConfig: config ? {
        heartbeatIntervalMs: config.heartbeat_interval_ms,
        taskPollIntervalMs: config.task_poll_interval_ms,
        maxConcurrentTasks: config.max_concurrent_tasks,
      } : null,
      taskStats,
      activitySummary,
      activityData,
      recentTasks,
      versionInfo: {
        currentVersion,
        recommendedVersion,
      },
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
      case 'fetcher':
        task = await createFetcherTask(workspaceId, {
          triggered_by: 'manual',
        })
        break

      case 'suggestion':
        // For manual trigger, we need to specify which candidate
        throw new Error('Suggestion requires a candidate_id')

      case 'apply':
        // For manual trigger, check all candidates
        task = await createAgentTask(workspaceId, 'apply', {
          check_all: true,
          triggered_by: triggeredBy,
        })
        break

      case 'logger':
        task = await createAgentTask(workspaceId, 'logger', {
          triggered_by: 'manual',
        })
        break

      case 'maintain':
        task = await createAgentTask(workspaceId, 'maintain', {
          triggered_by: 'manual',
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
   * Enable or disable an agent
   */
  async setAgentEnabled(
    workspaceId: string,
    enabled: boolean
  ): Promise<void> {
    const agent = await getActiveAgent(workspaceId)

    // If no agent exists, return gracefully - nothing to enable/disable
    if (!agent) {
      return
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

    // If no agent exists, return gracefully - nothing to revoke
    if (!agent) {
      return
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
      taskPollIntervalMs?: number
      heartbeatIntervalMs?: number
      maxConcurrentTasks?: number
      maxFetcherTasksPerHour?: number
      maxSuggestionRequestsPerHour?: number
      maxOpenaiTokensPerHour?: number
      logLevel?: 'debug' | 'info' | 'warn' | 'error'
      logRetentionDays?: number
    }
  ): Promise<void> {
    const config: any = {}

    if (updates.enabledTaskTypes !== undefined) {
      config.enabled_task_types = updates.enabledTaskTypes
    }

    if (updates.taskPollIntervalMs !== undefined) {
      config.task_poll_interval_ms = updates.taskPollIntervalMs
    }

    if (updates.heartbeatIntervalMs !== undefined) {
      config.heartbeat_interval_ms = updates.heartbeatIntervalMs
    }

    if (updates.maxConcurrentTasks !== undefined) {
      config.max_concurrent_tasks = updates.maxConcurrentTasks
    }

    if (updates.maxFetcherTasksPerHour !== undefined) {
      config.max_fetcher_tasks_per_hour = updates.maxFetcherTasksPerHour
    }

    if (updates.maxSuggestionRequestsPerHour !== undefined) {
      config.max_suggestion_requests_per_hour = updates.maxSuggestionRequestsPerHour
    }

    if (updates.maxOpenaiTokensPerHour !== undefined) {
      config.max_openai_tokens_per_hour = updates.maxOpenaiTokensPerHour
    }

    if (updates.logLevel !== undefined) {
      config.log_level = updates.logLevel
    }

    if (updates.logRetentionDays !== undefined) {
      config.log_retention_days = updates.logRetentionDays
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
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'
    const version = process.env.AGENT_VERSION || '1.0.0'
    const repoOwner = process.env.AGENT_REPO_OWNER || 'r-wa'
    const repoName = process.env.AGENT_REPO_NAME || 'adno-agent'

    return {
      shell: `# Download and install adno-agent for Linux/macOS
# (Coming soon - Windows binary available now)

wget https://github.com/${repoOwner}/${repoName}/releases/download/agent-v${version}/adno-agent-windows-x64.exe
chmod +x adno-agent-windows-x64.exe

# Create .env file with your configuration
# See Manual tab for full .env template`,

      powershell: `# Download and install adno-agent for Windows

# Download the agent binary
Invoke-WebRequest -Uri "https://github.com/${repoOwner}/${repoName}/releases/download/agent-v${version}/adno-agent-windows-x64.exe" -OutFile "adno-agent.exe"

# Verify checksum (optional but recommended)
$expectedHash = (Invoke-WebRequest -Uri "https://github.com/${repoOwner}/${repoName}/releases/download/agent-v${version}/adno-agent-windows-x64.exe.sha256").Content.Split()[0]
$actualHash = (Get-FileHash adno-agent.exe -Algorithm SHA256).Hash.ToLower()
if ($actualHash -eq $expectedHash) {
  Write-Host "✓ Checksum verified" -ForegroundColor Green
} else {
  Write-Host "✗ Checksum mismatch!" -ForegroundColor Red
  exit 1
}

# Create .env file (see Manual tab for full template)
# Then run: .\\adno-agent.exe`,

      docker: `# Docker support coming soon
# For now, download the Windows binary from:
# https://github.com/${repoOwner}/${repoName}/releases/tag/agent-v${version}`,

      manual: `# Windows Installation

# 1. Download the agent binary
# https://github.com/${repoOwner}/${repoName}/releases/download/agent-v${version}/adno-agent-windows-x64.exe

# 2. Create a .env file in the same directory as the executable:
ADNO_API_KEY=${apiKey}
ADNO_API_URL=${apiUrl}

# Azure DevOps Configuration
ADO_ORGANIZATION=your-org
ADO_PROJECT=YourProject
ADO_PAT_TOKEN=your-ado-pat

# Azure OpenAI Configuration
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
AZURE_OPENAI_API_KEY=your-openai-key
AZURE_OPENAI_DEPLOYMENT=gpt-4
AZURE_OPENAI_API_VERSION=2024-02-15-preview

# Optional: Override defaults
LOG_LEVEL=info
HEALTH_PORT=3001

# 3. Run the agent:
.\\adno-agent-windows-x64.exe

# The agent will:
# - Connect to ${apiUrl}
# - Fetch configuration (poll intervals, worker settings) from the server
# - Process tasks based on server-configured schedules
# - Send heartbeats to maintain online status

# View releases: https://github.com/${repoOwner}/${repoName}/releases`,
    }
  }
}

// Export singleton instance
export const agentManagementService = new AgentManagementService()