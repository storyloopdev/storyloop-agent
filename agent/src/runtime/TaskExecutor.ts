import type { AgentConfig } from '../config'
import type { BackendApiClient, AgentTask } from '../api/BackendApiClient'
import { logger } from '../utils/logger'

// Task handlers will be imported here
import { AdoSyncHandler } from '../tasks/AdoSyncHandler'
import { ClaritySuggestionHandler } from '../tasks/ClaritySuggestionHandler'
import { ConsensusEvaluationHandler } from '../tasks/ConsensusEvaluationHandler'

export interface TaskHandler {
  execute(task: AgentTask, context: TaskContext): Promise<Record<string, any>>
}

export interface TaskContext {
  config: AgentConfig
  apiClient: BackendApiClient
  workspaceId: string
  agentId: string
}

/**
 * Task executor that routes tasks to appropriate handlers
 */
export class TaskExecutor {
  private config: AgentConfig
  private apiClient: BackendApiClient
  private handlers: Map<string, TaskHandler>

  constructor(config: AgentConfig, apiClient: BackendApiClient) {
    this.config = config
    this.apiClient = apiClient

    // Register task handlers
    this.handlers = new Map<string, TaskHandler>([
      ['ado_sync', new AdoSyncHandler()],
      ['clarity_suggestion', new ClaritySuggestionHandler()],
      ['consensus_evaluation', new ConsensusEvaluationHandler()],
    ])
  }

  /**
   * Execute a task using the appropriate handler
   */
  async execute(task: AgentTask): Promise<Record<string, any>> {
    logger.info('Executing task', { taskId: task.id, type: task.type })

    const handler = this.handlers.get(task.type)
    if (!handler) {
      throw new Error(`No handler registered for task type: ${task.type}`)
    }

    const context = this.getTaskContext()

    try {
      const result = await handler.execute(task, context)
      logger.info('Task executed successfully', {
        taskId: task.id,
        type: task.type,
      })
      return result
    } catch (error: any) {
      logger.error('Task execution failed', {
        taskId: task.id,
        type: task.type,
        error: error.message,
      })
      throw error
    }
  }

  /**
   * Get task context for handlers
   */
  private getTaskContext(): TaskContext {
    const workspaceContext = this.apiClient.getWorkspaceContext()

    return {
      config: this.config,
      apiClient: this.apiClient,
      workspaceId: workspaceContext.workspaceId!,
      agentId: workspaceContext.agentId!,
    }
  }

  /**
   * Register a custom task handler
   */
  registerHandler(taskType: string, handler: TaskHandler): void {
    this.handlers.set(taskType, handler)
    logger.info('Registered task handler', { taskType })
  }
}