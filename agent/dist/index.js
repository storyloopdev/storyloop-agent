#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const AgentRuntime_1 = require("./runtime/AgentRuntime");
const config_1 = require("./config");
const logger_1 = require("./utils/logger");
/**
 * Main entry point for the adno agent
 */
async function main() {
    logger_1.logger.info('Starting adno agent...');
    try {
        // Load configuration from environment
        const config = (0, config_1.loadConfig)();
        // Validate required configuration
        if (!config.apiKey) {
            logger_1.logger.error('ADNO_API_KEY is required');
            process.exit(1);
        }
        if (!config.apiUrl) {
            logger_1.logger.error('ADNO_API_URL is required');
            process.exit(1);
        }
        logger_1.logger.info('Configuration loaded successfully', {
            apiUrl: config.apiUrl,
            pollIntervalMs: config.pollIntervalMs,
            maxConcurrentTasks: config.maxConcurrentTasks,
        });
        // Create and start the agent runtime
        const agent = new AgentRuntime_1.AgentRuntime(config);
        // Handle graceful shutdown
        const shutdown = async (signal) => {
            logger_1.logger.info(`Received ${signal}, shutting down gracefully...`);
            await agent.stop();
            process.exit(0);
        };
        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));
        process.on('SIGUSR2', () => shutdown('SIGUSR2')); // Nodemon restart
        // Start the agent
        await agent.start();
        logger_1.logger.info('Agent started successfully');
    }
    catch (error) {
        logger_1.logger.error('Failed to start agent', { error });
        process.exit(1);
    }
}
// Run main function
main().catch((error) => {
    logger_1.logger.error('Unhandled error in main', { error });
    process.exit(1);
});
//# sourceMappingURL=index.js.map