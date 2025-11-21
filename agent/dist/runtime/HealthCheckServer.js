"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HealthCheckServer = void 0;
const http_1 = __importDefault(require("http"));
const logger_1 = require("../utils/logger");
/**
 * HTTP health check server for monitoring agent status
 */
class HealthCheckServer {
    config;
    server = null;
    getHealthStatus = null;
    constructor(config) {
        this.config = config;
    }
    /**
     * Start the health check server
     */
    async start(getHealthStatus) {
        this.getHealthStatus = getHealthStatus;
        return new Promise((resolve, reject) => {
            this.server = http_1.default.createServer((req, res) => {
                this.handleRequest(req, res);
            });
            this.server.on('error', (error) => {
                logger_1.logger.error('Health check server error', { error });
                reject(error);
            });
            this.server.listen(this.config.healthCheckPort, () => {
                logger_1.logger.info('Health check server started', {
                    port: this.config.healthCheckPort,
                });
                resolve();
            });
        });
    }
    /**
     * Stop the health check server
     */
    async stop() {
        if (!this.server) {
            return;
        }
        return new Promise((resolve) => {
            this.server.close(() => {
                logger_1.logger.info('Health check server stopped');
                resolve();
            });
        });
    }
    /**
     * Handle HTTP requests
     */
    handleRequest(req, res) {
        const url = req.url || '/';
        // CORS headers
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        // Handle OPTIONS for CORS preflight
        if (req.method === 'OPTIONS') {
            res.writeHead(204);
            res.end();
            return;
        }
        // Only allow GET requests
        if (req.method !== 'GET') {
            res.writeHead(405, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Method not allowed' }));
            return;
        }
        // Route handling
        if (url === '/health') {
            this.handleHealthCheck(res);
        }
        else if (url === '/') {
            this.handleRoot(res);
        }
        else {
            res.writeHead(404, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Not found' }));
        }
    }
    /**
     * Handle /health endpoint
     */
    handleHealthCheck(res) {
        try {
            const status = this.getHealthStatus ? this.getHealthStatus() : { status: 'unknown' };
            const statusCode = status.status === 'healthy' ? 200 : 503;
            res.writeHead(statusCode, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(status, null, 2));
        }
        catch (error) {
            logger_1.logger.error('Health check failed', { error: error.message });
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
                status: 'error',
                error: error.message,
            }));
        }
    }
    /**
     * Handle / (root) endpoint
     */
    handleRoot(res) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            name: 'adno-agent',
            version: process.env.npm_package_version || '1.0.0',
            endpoints: {
                health: '/health',
            },
        }));
    }
}
exports.HealthCheckServer = HealthCheckServer;
//# sourceMappingURL=HealthCheckServer.js.map