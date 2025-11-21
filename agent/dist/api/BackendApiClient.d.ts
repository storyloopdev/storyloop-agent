import type { AgentConfig } from '../config';
export interface AgentTask {
    id: string;
    type: 'ado_sync' | 'clarity_suggestion' | 'consensus_evaluation';
    payload: Record<string, any>;
    scheduled_at: string;
    priority: number;
}
export interface VersionInfo {
    recommended_version: string;
    download_url: string;
    checksum_sha256: string;
    release_notes: string | null;
    is_required: boolean;
    should_update: boolean;
}
export interface AgentConfigResponse {
    poll_interval_ms: number;
    heartbeat_interval_ms: number;
    enabled_task_types: string[];
    max_concurrent_tasks: number;
    limits: {
        max_ado_syncs_per_hour: number;
        max_clarity_requests_per_hour: number;
        max_openai_tokens_per_hour: number;
    };
    version: string;
    version_info?: VersionInfo | null;
}
export interface WorkspaceConfigResponse {
    ado_organization: string | null;
    ado_project: string | null;
    ado_team: string | null;
    ado_pat_token: string | null;
    azure_openai_endpoint: string | null;
    azure_openai_deployment: string | null;
    azure_openai_api_key: string | null;
    azure_openai_api_version: string;
    config_status: {
        ado_configured: boolean;
        openai_configured: boolean;
    };
}
export interface SignalPayload {
    type: 'heartbeat' | 'task_started' | 'task_completed' | 'task_failed' | 'log' | 'agent_starting' | 'agent_stopping' | 'error';
    payload?: Record<string, any>;
    severity?: 'debug' | 'info' | 'warn' | 'error';
    message?: string;
    timestamp?: string;
}
/**
 * API client for communicating with the adno backend
 */
export declare class BackendApiClient {
    private client;
    private config;
    private workspaceId;
    private workspaceName;
    private agentId;
    private configVersion;
    constructor(config: AgentConfig);
    /**
     * Authenticate with the backend and get workspace context
     */
    authenticate(): Promise<boolean>;
    /**
     * Get agent configuration from backend
     */
    getConfig(): Promise<AgentConfigResponse | null>;
    /**
     * Get workspace configuration (ADO and OpenAI credentials)
     */
    getWorkspaceConfig(): Promise<WorkspaceConfigResponse | null>;
    /**
     * Send signals (heartbeats, logs, etc) to backend
     */
    sendSignals(signals: SignalPayload[]): Promise<boolean>;
    /**
     * Send a single signal
     */
    sendSignal(signal: SignalPayload): Promise<boolean>;
    /**
     * Get pending tasks from backend
     */
    getTasks(limit?: number): Promise<AgentTask[]>;
    /**
     * Claim a task atomically
     */
    claimTask(taskId: string): Promise<AgentTask | null>;
    /**
     * Mark a task as completed
     */
    completeTask(taskId: string, result: Record<string, any>): Promise<boolean>;
    /**
     * Mark a task as failed
     */
    failTask(taskId: string, error: string, retryable?: boolean): Promise<boolean>;
    /**
     * Get workspace context
     */
    getWorkspaceContext(): {
        workspaceId: string | null;
        workspaceName: string | null;
        agentId: string | null;
        configVersion: string | null;
    };
}
/**
 * Retry wrapper for API calls
 */
export declare function withRetry<T>(fn: () => Promise<T>, maxRetries?: number, backoffMs?: number): Promise<T>;
//# sourceMappingURL=BackendApiClient.d.ts.map