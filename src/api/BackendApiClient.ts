import type { HttpClient } from '../http/types'
import type { ConfigVersionStore } from '../state/ConfigVersionStore'
import { logger } from '../utils/logger'
import { getErrorInfo } from '../../../src/shared/errors/http'

// Import from shared types (monorepo)
// Re-export for backwards compatibility with existing agent code
export type {
  AgentTask,
  AgentTaskType,
  // Task payload types
  FetcherTaskPayload,
  SuggestionTaskPayload,
  ApplyTaskPayload,
  LoggerTaskPayload,
  MaintainTaskPayload,
  TaskPayloadMap,
  TaskPayload,
  TypedAgentTask,
  // Version types
  VersionInfo,
  HealthState,
  ServiceHealthSummary,
  WorkspaceServiceHealth,
  // Worker settings
  FetcherWorkerSettings,
  SuggestionWorkerSettings,
  ApplyWorkerSettings,
  LoggerWorkerSettings,
  MaintainWorkerSettings,
  WorkerSettings,
  // Config types
  AgentConfigResponse,
  GetTasksResponse,
  CreateTaskRequest,
  TypedCreateTaskRequest,
  CreateTaskResponse,
  WorkspaceConfigResponse,
  // Signal types
  SignalCategory,
  SignalEventType,
  SignalSeverity,
  SignalPayload,
} from '../../../src/shared/types/agent'

import type {
  AgentTask,
  AgentConfigResponse,
  GetTasksResponse,
  CreateTaskRequest,
  CreateTaskResponse,
  WorkspaceConfigResponse,
  SignalPayload,
} from '../../../src/shared/types/agent'

/**
 * API client for communicating with the adno backend
 * Uses injected HttpClient for all HTTP operations (retry, circuit breaker, logging handled by decorators)
 */
export class BackendApiClient {
  private httpClient: HttpClient
  private configVersionStore: ConfigVersionStore

  constructor(httpClient: HttpClient, configVersionStore: ConfigVersionStore) {
    this.httpClient = httpClient
    this.configVersionStore = configVersionStore
  }

  /**
   * Authenticate with the backend by attempting to fetch config
   * All agent endpoints perform authentication, so a successful config fetch confirms auth
   */
  async authenticate(): Promise<boolean> {
    try {
      const config = await this.httpClient.request<AgentConfigResponse>('/api/agent/config')
      this.configVersionStore.setVersion(config.version)

      logger.info('Authenticated successfully', {
        configVersion: config.version,
      })

      return true
    } catch (error: unknown) {
      const { title, status, detail } = getErrorInfo(error)

      // Distinguish auth failures from infrastructure failures
      if (status === 401) {
        logger.error(title || 'Authentication failed: Invalid or expired API key', {
          status,
          detail,
          suggestion: 'Check ADNO_API_KEY environment variable',
        })
      } else if (status === 403) {
        logger.error(title || 'Authentication failed: Permission denied', {
          status,
          detail,
          suggestion: 'API key does not have required permissions',
        })
      } else {
        logger.error(title || 'Authentication request failed', {
          status,
          detail,
          suggestion: 'Check network connectivity and backend availability',
        })
      }

      return false
    }
  }

  /**
   * Get agent configuration from backend
   */
  async getConfig(): Promise<AgentConfigResponse | null> {
    try {
      return await this.httpClient.request<AgentConfigResponse>('/api/agent/config')
    } catch (error: unknown) {
      const { title, status, detail } = getErrorInfo(error)
      logger.error(title || 'Failed to get config', { status, detail })
      return null
    }
  }

  /**
   * Get workspace configuration (provider and OpenAI credentials)
   */
  async getWorkspaceConfig(): Promise<WorkspaceConfigResponse | null> {
    try {
      const data = await this.httpClient.request<WorkspaceConfigResponse>('/api/agent/workspace-config')
      logger.info('[BackendApiClient] Fetched workspace configuration', {
        provider_configured: data.config_status?.provider_configured,
        openai_configured: data.config_status?.openai_configured,
      })
      return data
    } catch (error: unknown) {
      const { title, status, detail } = getErrorInfo(error)
      logger.error(title || 'Failed to get workspace config', { status, detail })
      return null
    }
  }

  /**
   * Send signals (heartbeats, logs, etc) to backend
   */
  async sendSignals(signals: SignalPayload[]): Promise<boolean> {
    try {
      await this.httpClient.request('/api/agent/signal', {
        method: 'POST',
        body: JSON.stringify({ signals }),
      })
      return true
    } catch (error: unknown) {
      const { title, status, detail } = getErrorInfo(error)
      logger.error(title || 'Failed to send signals', { status, detail })
      return false
    }
  }

  /**
   * Send a single signal
   */
  async sendSignal(signal: SignalPayload): Promise<boolean> {
    return this.sendSignals([signal])
  }

  /**
   * Get pending tasks from backend
   * Also returns config if version changed (piggyback pattern)
   */
  async getTasks(limit: number = 10): Promise<GetTasksResponse> {
    try {
      // Include config_version for piggyback - server returns config only if version changed
      const version = this.configVersionStore.getVersion()
      const versionParam = version ? `&config_version=${version}` : ''
      const data = await this.httpClient.request<GetTasksResponse>(`/api/agent/tasks?limit=${limit}${versionParam}`)

      // Update config version if new config received
      if (data.config) {
        this.configVersionStore.setVersion(data.config.version)
        logger.info('Config updated via piggyback', { version: data.config.version })
      }

      return {
        tasks: data.tasks || [],
        config: data.config,
      }
    } catch (error: unknown) {
      const { title, status, detail } = getErrorInfo(error)
      logger.error(title || 'Failed to get tasks', { status, detail })
      return { tasks: [] }
    }
  }

  /**
   * Create a new task (used by worker schedulers)
   * Returns 'already_pending' if task with same type already exists
   */
  async createTask(request: CreateTaskRequest): Promise<CreateTaskResponse | null> {
    try {
      const data = await this.httpClient.request<CreateTaskResponse>('/api/agent/tasks', {
        method: 'POST',
        body: JSON.stringify(request),
      })
      logger.debug('Task created', {
        taskId: data.task_id,
        status: data.status,
        type: request.type,
      })
      return data
    } catch (error: unknown) {
      const { title, status, detail } = getErrorInfo(error)
      logger.error(title || 'Failed to create task', {
        type: request.type,
        status,
        detail,
      })
      return null
    }
  }

  /**
   * Claim a task atomically
   */
  async claimTask(taskId: string): Promise<AgentTask | null> {
    try {
      const data = await this.httpClient.request<{ claimed: boolean; task?: AgentTask }>(`/api/agent/tasks/${taskId}/claim`, {
        method: 'POST',
      })
      if (data.claimed) {
        return data.task || null
      }
      return null
    } catch (error: unknown) {
      const { title, status, detail } = getErrorInfo(error)
      logger.error(title || 'Failed to claim task', { taskId, status, detail })
      return null
    }
  }

  /**
   * Mark a task as completed
   */
  async completeTask(taskId: string, result: Record<string, any>): Promise<boolean> {
    try {
      await this.httpClient.request(`/api/agent/tasks/${taskId}/complete`, {
        method: 'POST',
        body: JSON.stringify({ result }),
      })
      return true
    } catch (error: unknown) {
      const { title, status, detail } = getErrorInfo(error)
      logger.error(title || 'Failed to complete task', { taskId, status, detail })
      return false
    }
  }

  /**
   * Mark a task as failed
   */
  async failTask(taskId: string, error: string, retryable: boolean = true): Promise<boolean> {
    try {
      await this.httpClient.request(`/api/agent/tasks/${taskId}/fail`, {
        method: 'POST',
        body: JSON.stringify({ error, retryable }),
      })
      return true
    } catch (err: unknown) {
      const { title, status, detail } = getErrorInfo(err)
      logger.error(title || 'Failed to report task failure', { taskId, status, detail })
      return false
    }
  }

  /**
   * Get workspace context
   * Note: workspaceId, workspaceName, and agentId are no longer tracked
   * as all API endpoints handle authentication internally
   */
  getWorkspaceContext() {
    return {
      workspaceId: null as string | null,
      workspaceName: null as string | null,
      agentId: null as string | null,
      configVersion: this.configVersionStore.getVersion(),
    }
  }
}
