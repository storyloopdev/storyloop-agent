import type { AgentConfig } from '../config';
/**
 * Main agent runtime that manages task polling, execution, and lifecycle
 */
export declare class AgentRuntime {
    private config;
    private apiClient;
    private taskExecutor;
    private healthCheckServer;
    private versionChecker;
    private isRunning;
    private isShuttingDown;
    private heartbeatInterval;
    private configPollInterval;
    private taskPollInterval;
    private backendConfig;
    private workspaceConfig;
    private activeTasks;
    constructor(config: AgentConfig);
    /**
     * Start the agent runtime
     */
    start(): Promise<void>;
    /**
     * Stop the agent runtime gracefully
     */
    stop(): Promise<void>;
    /**
     * Load workspace configuration (ADO/OpenAI credentials) from backend
     */
    private loadWorkspaceConfig;
    /**
     * Load configuration from backend
     */
    private loadConfig;
    /**
     * Update polling intervals based on backend config
     */
    private updateIntervals;
    /**
     * Start sending heartbeats
     */
    private startHeartbeat;
    /**
     * Start polling for config updates
     */
    private startConfigPolling;
    /**
     * Start polling for tasks
     */
    private startTaskPolling;
    /**
     * Send heartbeat to backend
     */
    private sendHeartbeat;
    /**
     * Poll for tasks and execute them
     */
    private pollAndExecuteTasks;
    /**
     * Execute a single task
     */
    private executeTask;
    /**
     * Get health status for health check endpoint
     */
    private getHealthStatus;
}
//# sourceMappingURL=AgentRuntime.d.ts.map