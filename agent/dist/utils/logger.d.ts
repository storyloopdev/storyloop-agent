/**
 * Simple structured logger for the agent
 */
declare class Logger {
    private logLevel;
    private logFormat;
    constructor();
    private shouldLog;
    private formatLog;
    debug(message: string, data?: any): void;
    info(message: string, data?: any): void;
    warn(message: string, data?: any): void;
    error(message: string, data?: any): void;
}
export declare const logger: Logger;
export {};
//# sourceMappingURL=logger.d.ts.map