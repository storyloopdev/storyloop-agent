"use strict";
/**
 * Simple structured logger for the agent
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
class Logger {
    logLevel = 'info';
    logFormat = 'json';
    constructor() {
        this.logLevel = process.env.LOG_LEVEL || 'info';
        this.logFormat = process.env.LOG_FORMAT || 'json';
    }
    shouldLog(level) {
        const levels = ['debug', 'info', 'warn', 'error'];
        return levels.indexOf(level) >= levels.indexOf(this.logLevel);
    }
    formatLog(level, message, data) {
        const entry = {
            timestamp: new Date().toISOString(),
            level,
            message,
            data,
        };
        if (this.logFormat === 'json') {
            return JSON.stringify(entry);
        }
        // Text format
        const dataStr = data ? ` ${JSON.stringify(data)}` : '';
        return `[${entry.timestamp}] ${level.toUpperCase()}: ${message}${dataStr}`;
    }
    debug(message, data) {
        if (this.shouldLog('debug')) {
            console.debug(this.formatLog('debug', message, data));
        }
    }
    info(message, data) {
        if (this.shouldLog('info')) {
            console.info(this.formatLog('info', message, data));
        }
    }
    warn(message, data) {
        if (this.shouldLog('warn')) {
            console.warn(this.formatLog('warn', message, data));
        }
    }
    error(message, data) {
        if (this.shouldLog('error')) {
            console.error(this.formatLog('error', message, data));
        }
    }
}
exports.logger = new Logger();
//# sourceMappingURL=logger.js.map