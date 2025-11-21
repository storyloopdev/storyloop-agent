import type { AgentConfig } from '../config';
import type { BackendApiClient, AgentTask, WorkspaceConfigResponse } from '../api/BackendApiClient';
export interface TaskHandler {
    execute(task: AgentTask, context: TaskContext): Promise<Record<string, any>>;
}
export interface TaskContext {
    config: AgentConfig;
    apiClient: BackendApiClient;
    workspaceId: string;
    agentId: string;
    workspaceConfig: WorkspaceConfigResponse | null;
}
/**
 * Task executor that routes tasks to appropriate handlers
 */
export declare class TaskExecutor {
    private config;
    private apiClient;
    private workspaceConfig;
    private handlers;
    constructor(config: AgentConfig, apiClient: BackendApiClient);
    /**
     * Set workspace configuration (ADO/OpenAI credentials)
     */
    setWorkspaceConfig(config: WorkspaceConfigResponse): void;
    /**
     * Execute a task using the appropriate handler
     */
    execute(task: AgentTask): Promise<Record<string, any>>;
    /**
     * Get task context for handlers
     */
    private getTaskContext;
    /**
     * Register a custom task handler
     */
    registerHandler(taskType: string, handler: TaskHandler): void;
}
//# sourceMappingURL=TaskExecutor.d.ts.map