"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BackendApiClient = void 0;
exports.withRetry = withRetry;
const axios_1 = __importDefault(require("axios"));
const logger_1 = require("../utils/logger");
/**
 * API client for communicating with the adno backend
 */
class BackendApiClient {
    client;
    config;
    workspaceId = null;
    workspaceName = null;
    agentId = null;
    configVersion = null;
    constructor(config) {
        this.config = config;
        this.client = axios_1.default.create({
            baseURL: config.apiUrl,
            headers: {
                'Authorization': `Bearer ${config.apiKey}`,
                'Content-Type': 'application/json',
            },
            timeout: 30000, // 30 seconds
        });
        // Add request interceptor for logging
        this.client.interceptors.request.use((config) => {
            logger_1.logger.debug('API Request', {
                method: config.method,
                url: config.url,
            });
            return config;
        }, (error) => {
            logger_1.logger.error('API Request Error', { error: error.message });
            return Promise.reject(error);
        });
        // Add response interceptor for logging
        this.client.interceptors.response.use((response) => {
            logger_1.logger.debug('API Response', {
                status: response.status,
                url: response.config.url,
            });
            return response;
        }, (error) => {
            logger_1.logger.error('API Response Error', {
                status: error.response?.status,
                url: error.config?.url,
                message: error.message,
            });
            return Promise.reject(error);
        });
    }
    /**
     * Authenticate with the backend and get workspace context
     */
    async authenticate() {
        try {
            const response = await this.client.post('/api/agent/auth');
            this.workspaceId = response.data.workspace_id;
            this.workspaceName = response.data.workspace_name;
            this.agentId = response.data.agent_id;
            this.configVersion = response.data.config_version;
            logger_1.logger.info('Authenticated successfully', {
                workspaceId: this.workspaceId,
                workspaceName: this.workspaceName,
                agentId: this.agentId,
            });
            return true;
        }
        catch (error) {
            logger_1.logger.error('Authentication failed', {
                error: error.message,
                status: error.response?.status,
            });
            return false;
        }
    }
    /**
     * Get agent configuration from backend
     */
    async getConfig() {
        try {
            const response = await this.client.get('/api/agent/config');
            return response.data;
        }
        catch (error) {
            logger_1.logger.error('Failed to get config', { error: error.message });
            return null;
        }
    }
    /**
     * Get workspace configuration (ADO and OpenAI credentials)
     */
    async getWorkspaceConfig() {
        try {
            const response = await this.client.get('/api/agent/workspace-config');
            logger_1.logger.info('[BackendApiClient] Fetched workspace configuration', {
                ado_configured: response.data.config_status?.ado_configured,
                openai_configured: response.data.config_status?.openai_configured,
            });
            return response.data;
        }
        catch (error) {
            logger_1.logger.error('[BackendApiClient] Failed to get workspace config', { error: error.message });
            return null;
        }
    }
    /**
     * Send signals (heartbeats, logs, etc) to backend
     */
    async sendSignals(signals) {
        try {
            await this.client.post('/api/agent/signal', { signals });
            return true;
        }
        catch (error) {
            logger_1.logger.error('Failed to send signals', { error: error.message });
            return false;
        }
    }
    /**
     * Send a single signal
     */
    async sendSignal(signal) {
        return this.sendSignals([signal]);
    }
    /**
     * Get pending tasks from backend
     */
    async getTasks(limit = 10) {
        try {
            const response = await this.client.get(`/api/agent/tasks?limit=${limit}`);
            return response.data.tasks || [];
        }
        catch (error) {
            logger_1.logger.error('Failed to get tasks', { error: error.message });
            return [];
        }
    }
    /**
     * Claim a task atomically
     */
    async claimTask(taskId) {
        try {
            const response = await this.client.post(`/api/agent/tasks/${taskId}/claim`);
            if (response.data.claimed) {
                return response.data.task;
            }
            return null;
        }
        catch (error) {
            logger_1.logger.error('Failed to claim task', { taskId, error: error.message });
            return null;
        }
    }
    /**
     * Mark a task as completed
     */
    async completeTask(taskId, result) {
        try {
            await this.client.post(`/api/agent/tasks/${taskId}/complete`, { result });
            return true;
        }
        catch (error) {
            logger_1.logger.error('Failed to complete task', { taskId, error: error.message });
            return false;
        }
    }
    /**
     * Mark a task as failed
     */
    async failTask(taskId, error, retryable = true) {
        try {
            await this.client.post(`/api/agent/tasks/${taskId}/fail`, { error, retryable });
            return true;
        }
        catch (error) {
            logger_1.logger.error('Failed to fail task', { taskId, error: error.message });
            return false;
        }
    }
    /**
     * Get workspace context
     */
    getWorkspaceContext() {
        return {
            workspaceId: this.workspaceId,
            workspaceName: this.workspaceName,
            agentId: this.agentId,
            configVersion: this.configVersion,
        };
    }
}
exports.BackendApiClient = BackendApiClient;
/**
 * Retry wrapper for API calls
 */
async function withRetry(fn, maxRetries = 3, backoffMs = 1000) {
    let lastError = null;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        }
        catch (error) {
            lastError = error;
            // Don't retry on 4xx errors (except 429 rate limit)
            if (error.response?.status >= 400 && error.response?.status < 500 && error.response?.status !== 429) {
                throw error;
            }
            if (attempt < maxRetries) {
                const delay = backoffMs * Math.pow(2, attempt - 1);
                logger_1.logger.warn(`Retrying after ${delay}ms (attempt ${attempt}/${maxRetries})`, {
                    error: error.message,
                });
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
    }
    throw lastError;
}
//# sourceMappingURL=BackendApiClient.js.map