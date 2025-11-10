/**
 * Log level severity
 */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

/**
 * Structured metadata for log entries
 */
export type LogMetadata = Record<string, unknown>

/**
 * Logger interface for structured logging
 *
 * All worker components receive a logger instance for consistent logging.
 * Implementations can format and route logs as needed (console, file, external service).
 */
export interface Logger {
  /**
   * Log a debug message (detailed diagnostic info)
   */
  debug(message: string, meta?: LogMetadata): void

  /**
   * Log an info message (general informational)
   */
  info(message: string, meta?: LogMetadata): void

  /**
   * Log a warning message (something unexpected but not critical)
   */
  warn(message: string, meta?: LogMetadata): void

  /**
   * Log an error message (critical issue)
   */
  error(message: string, meta?: LogMetadata): void

  /**
   * Create a child logger with additional context
   * Useful for adding job-specific or component-specific metadata
   *
   * @param context - Additional metadata added to all log entries
   */
  child(context: LogMetadata): Logger
}
