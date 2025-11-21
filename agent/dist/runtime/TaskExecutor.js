"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaskExecutor = void 0;
const logger_1 = require("../utils/logger");
// Task handlers will be imported here
const AdoSyncHandler_1 = require("../tasks/AdoSyncHandler");
const ClaritySuggestionHandler_1 = require("../tasks/ClaritySuggestionHandler");
const ConsensusEvaluationHandler_1 = require("../tasks/ConsensusEvaluationHandler");
/**
 * Task executor that routes tasks to appropriate handlers
 */
class TaskExecutor {
    config;
    apiClient;
    workspaceConfig = null;
    handlers;
    constructor(config, apiClient) {
        this.config = config;
        this.apiClient = apiClient;
        // Register task handlers
        this.handlers = new Map([
            ['ado_sync', new AdoSyncHandler_1.AdoSyncHandler()],
            ['clarity_suggestion', new ClaritySuggestionHandler_1.ClaritySuggestionHandler()],
            ['consensus_evaluation', new ConsensusEvaluationHandler_1.ConsensusEvaluationHandler()],
        ]);
    }
    /**
     * Set workspace configuration (ADO/OpenAI credentials)
     */
    setWorkspaceConfig(config) {
        this.workspaceConfig = config;
        logger_1.logger.info('Workspace configuration set in TaskExecutor', {
            ado_configured: config.config_status.ado_configured,
            openai_configured: config.config_status.openai_configured,
        });
    }
    /**
     * Execute a task using the appropriate handler
     */
    async execute(task) {
        logger_1.logger.info('Executing task', { taskId: task.id, type: task.type });
        const handler = this.handlers.get(task.type);
        if (!handler) {
            throw new Error(`No handler registered for task type: ${task.type}`);
        }
        const context = this.getTaskContext();
        try {
            const result = await handler.execute(task, context);
            logger_1.logger.info('Task executed successfully', {
                taskId: task.id,
                type: task.type,
            });
            return result;
        }
        catch (error) {
            logger_1.logger.error('Task execution failed', {
                taskId: task.id,
                type: task.type,
                error: error.message,
            });
            throw error;
        }
    }
    /**
     * Get task context for handlers
     */
    getTaskContext() {
        const workspaceContext = this.apiClient.getWorkspaceContext();
        return {
            config: this.config,
            apiClient: this.apiClient,
            workspaceId: workspaceContext.workspaceId,
            agentId: workspaceContext.agentId,
            workspaceConfig: this.workspaceConfig,
        };
    }
    /**
     * Register a custom task handler
     */
    registerHandler(taskType, handler) {
        this.handlers.set(taskType, handler);
        logger_1.logger.info('Registered task handler', { taskType });
    }
}
exports.TaskExecutor = TaskExecutor;
//# sourceMappingURL=TaskExecutor.js.map