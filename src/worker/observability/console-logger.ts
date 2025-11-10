import { Logger, LogLevel, LogMetadata } from '../core/interfaces'

/**
 * Console logger implementation with structured output
 *
 * Provides basic logging functionality using console methods.
 * Formats log entries with timestamps, levels, and JSON metadata.
 */
export class ConsoleLogger implements Logger {
  constructor(
    private readonly context: LogMetadata = {},
    private readonly workerId?: string,
  ) {}

  debug(message: string, meta?: LogMetadata): void {
    this.log('debug', message, meta)
  }

  info(message: string, meta?: LogMetadata): void {
    this.log('info', message, meta)
  }

  warn(message: string, meta?: LogMetadata): void {
    this.log('warn', message, meta)
  }

  error(message: string, meta?: LogMetadata): void {
    this.log('error', message, meta)
  }

  child(context: LogMetadata): Logger {
    return new ConsoleLogger(
      { ...this.context, ...context },
      this.workerId,
    )
  }

  private safeStringify(v: unknown): string {
    try {
      return JSON.stringify(v)
    } catch {
      return '"[unserializable]"'
    }
  }

  private log(level: LogLevel, message: string, meta?: LogMetadata): void {
    const timestamp = new Date().toISOString()
    const combinedMeta = { ...this.context, ...(meta ?? {}) }
    const metaStr = Object.keys(combinedMeta).length > 0
      ? ` ${this.safeStringify(combinedMeta)}`
      : ''

    const workerPrefix = this.workerId ? `[${this.workerId}] ` : ''
    const entry = `[${timestamp}] ${workerPrefix}${level.toUpperCase()} ${message}${metaStr}`

    switch (level) {
      case 'error':
        console.error(entry)
        break
      case 'warn':
        console.warn(entry)
        break
      case 'debug':
      case 'info':
      default:
        console.log(entry)
        break
    }
  }
}
