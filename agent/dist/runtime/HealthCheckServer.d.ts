import type { AgentConfig } from '../config';
/**
 * HTTP health check server for monitoring agent status
 */
export declare class HealthCheckServer {
    private config;
    private server;
    private getHealthStatus;
    constructor(config: AgentConfig);
    /**
     * Start the health check server
     */
    start(getHealthStatus: () => any): Promise<void>;
    /**
     * Stop the health check server
     */
    stop(): Promise<void>;
    /**
     * Handle HTTP requests
     */
    private handleRequest;
    /**
     * Handle /health endpoint
     */
    private handleHealthCheck;
    /**
     * Handle / (root) endpoint
     */
    private handleRoot;
}
//# sourceMappingURL=HealthCheckServer.d.ts.map