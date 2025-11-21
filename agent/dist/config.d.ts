export interface AgentConfig {
    apiKey: string;
    apiUrl: string;
    pollIntervalMs: number;
    heartbeatIntervalMs: number;
    maxConcurrentTasks: number;
    healthCheckPort: number;
    adoOrganization?: string;
    adoProject?: string;
    adoPatToken?: string;
    azureOpenAiEndpoint?: string;
    azureOpenAiApiKey?: string;
    azureOpenAiDeployment?: string;
    azureOpenAiApiVersion?: string;
    logLevel: 'debug' | 'info' | 'warn' | 'error';
    logFormat: 'json' | 'text';
}
/**
 * Load agent configuration from environment variables
 */
export declare function loadConfig(): AgentConfig;
/**
 * Validate agent configuration
 */
export declare function validateConfig(config: AgentConfig): {
    valid: boolean;
    errors: string[];
};
//# sourceMappingURL=config.d.ts.map