/**
 * Application logger utility
 *
 * Provides structured logging with consistent formatting across the application.
 * For production use, this can be extended to integrate with external logging services
 * (e.g., Datadog, LogRocket, Sentry).
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'
export type LogMetadata = Record<string, unknown>

interface LogEntry {
  timestamp: string
  level: LogLevel
  message: string
  metadata?: LogMetadata
}

class Logger {
  constructor(private readonly context: LogMetadata = {}) {}

  /**
   * Log a debug message (detailed diagnostic info)
   * Only logged in development mode
   */
  debug(message: string, meta?: LogMetadata): void {
    if (process.env.NODE_ENV !== 'production') {
      this.log('debug', message, meta)
    }
  }

  /**
   * Log an info message (general informational)
   */
  info(message: string, meta?: LogMetadata): void {
    this.log('info', message, meta)
  }

  /**
   * Log a warning message (something unexpected but not critical)
   */
  warn(message: string, meta?: LogMetadata): void {
    this.log('warn', message, meta)
  }

  /**
   * Log an error message (critical issue)
   */
  error(message: string, meta?: LogMetadata): void {
    this.log('error', message, meta)
  }

  /**
   * Create a child logger with additional context
   * Useful for adding request-specific or component-specific metadata
   */
  child(context: LogMetadata): Logger {
    return new Logger({ ...this.context, ...context })
  }

  private log(level: LogLevel, message: string, meta?: LogMetadata): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      metadata: { ...this.context, ...meta },
    }

    // Format log entry
    const metaStr =
      entry.metadata && Object.keys(entry.metadata).length > 0
        ? ` ${JSON.stringify(entry.metadata)}`
        : ''

    const formattedMessage = `[${entry.timestamp}] ${level.toUpperCase()} ${message}${metaStr}`

    // Output to appropriate console method
    switch (level) {
      case 'error':
        console.error(formattedMessage)
        break
      case 'warn':
        console.warn(formattedMessage)
        break
      case 'debug':
      case 'info':
      default:
        console.log(formattedMessage)
        break
    }

    // In production, you could send to external logging service here
    // Example: sendToDatadog(entry), sendToSentry(entry), etc.
  }
}

/**
 * Default logger instance for application-wide use
 */
export const logger = new Logger()

/**
 * Create a logger with initial context
 * Useful for adding service/module-specific metadata
 *
 * @example
 * const syncLogger = createLogger({ service: 'ado-sync' })
 * syncLogger.info('Starting sync', { workItemCount: 150 })
 *
 * @example
 * const authLogger = createLogger({ module: 'auth-guards' })
 * authLogger.debug('Session check', { hasUser: true })
 */
export function createLogger(context: LogMetadata): Logger {
  return new Logger(context)
}

/**
 * Helper to sanitize sensitive data before logging
 * Truncates user IDs, emails, and other PII
 */
export function sanitizeForLog(data: LogMetadata): LogMetadata {
  const sanitized: LogMetadata = {}
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string') {
      // Truncate email addresses
      if (key === 'email' && value.includes('@')) {
        const localPart = value.split('@')[0]
        const truncatedLocal = localPart.substring(0, Math.min(3, localPart.length))
        sanitized[key] = `${truncatedLocal}...@...`
      }
      // Truncate UUIDs and long IDs
      else if ((key.includes('Id') || key === 'id') && value.length > 10) {
        sanitized[key] = `${value.substring(0, Math.min(8, value.length))}...`
      }
      else {
        sanitized[key] = value
      }
    } else {
      sanitized[key] = value
    }
  }
  return sanitized
}
