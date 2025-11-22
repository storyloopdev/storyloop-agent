/**
 * Structured Logger for Workers
 *
 * Provides buffered logging with automatic batch submission to the API.
 * Supports dynamic log level configuration and graceful fallback to console.
 */

import type { AgentSignalType } from '@/lib/db/queries/agent-signals'

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'
export type LogSeverity = LogLevel

interface LogEntry {
  level: LogLevel
  message: string
  meta?: Record<string, unknown>
  timestamp: Date
  workerId?: string
  taskId?: string
}

interface StructuredLoggerConfig {
  workerId: string
  apiKey?: string
  apiUrl?: string
  maxBufferSize?: number
  bufferTimeoutMs?: number
  logLevel?: LogLevel
  fallbackToConsole?: boolean
}

/**
 * Map log levels to numeric values for comparison
 */
const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
}

/**
 * Structured logger that buffers logs and sends them to the API in batches
 */
export class StructuredLogger {
  private buffer: LogEntry[] = []
  private config: Required<StructuredLoggerConfig>
  private flushTimer: NodeJS.Timeout | null = null
  private isShuttingDown = false

  constructor(config: StructuredLoggerConfig) {
    this.config = {
      workerId: config.workerId,
      apiKey: config.apiKey || '',
      apiUrl: config.apiUrl || process.env.API_URL || 'http://localhost:3000',
      maxBufferSize: config.maxBufferSize || 100,
      bufferTimeoutMs: config.bufferTimeoutMs || 30000, // 30 seconds
      logLevel: config.logLevel || 'info',
      fallbackToConsole: config.fallbackToConsole ?? true,
    }

    // Set up automatic flush timer
    this.scheduleFlush()

    // Handle graceful shutdown
    process.on('beforeExit', () => this.shutdown())
    process.on('SIGTERM', () => this.shutdown())
    process.on('SIGINT', () => this.shutdown())
  }

  /**
   * Set the log level dynamically
   */
  setLogLevel(level: LogLevel): void {
    this.config.logLevel = level
    this.log('info', `Log level changed to ${level}`)
  }

  /**
   * Main logging method
   */
  log(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
    // Check if this log level should be recorded
    if (LOG_LEVELS[level] < LOG_LEVELS[this.config.logLevel]) {
      return
    }

    const entry: LogEntry = {
      level,
      message,
      meta,
      timestamp: new Date(),
      workerId: this.config.workerId,
    }

    // Add to buffer
    this.buffer.push(entry)

    // Also log to console if enabled
    if (this.config.fallbackToConsole) {
      this.logToConsole(entry)
    }

    // Check if we should flush
    if (this.buffer.length >= this.config.maxBufferSize) {
      this.flush()
    }
  }

  /**
   * Convenience methods for different log levels
   */
  debug(message: string, meta?: Record<string, unknown>): void {
    this.log('debug', message, meta)
  }

  info(message: string, meta?: Record<string, unknown>): void {
    this.log('info', message, meta)
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    this.log('warn', message, meta)
  }

  error(message: string, meta?: Record<string, unknown>): void {
    this.log('error', message, meta)
  }

  /**
   * Create a child logger with additional context
   */
  child(context: { taskId?: string; [key: string]: any }): ChildLogger {
    return new ChildLogger(this, context)
  }

  /**
   * Flush the buffer to the API
   */
  async flush(): Promise<void> {
    if (this.buffer.length === 0 || this.isShuttingDown) {
      return
    }

    // Reset flush timer
    this.clearFlushTimer()
    this.scheduleFlush()

    // Get logs to send
    const logsToSend = [...this.buffer]
    this.buffer = []

    try {
      // If no API key, just log to console
      if (!this.config.apiKey) {
        if (this.config.fallbackToConsole) {
          console.warn('[StructuredLogger] No API key configured, skipping API submission')
        }
        return
      }

      // Send logs to API
      await this.sendLogsToApi(logsToSend)
    } catch (error) {
      // On failure, log error and optionally add logs back to buffer
      console.error('[StructuredLogger] Failed to send logs to API:', error)

      // Add logs back to buffer if we're not at max capacity
      if (this.buffer.length + logsToSend.length <= this.config.maxBufferSize * 2) {
        this.buffer.unshift(...logsToSend)
      }
    }
  }

  /**
   * Send logs to the API endpoint
   */
  private async sendLogsToApi(logs: LogEntry[]): Promise<void> {
    const url = `${this.config.apiUrl}/api/agent/signal`

    // Convert logs to signal format
    const signals = logs.map(log => ({
      signal_type: 'log' as AgentSignalType,
      severity: log.level,
      message: log.message,
      payload: {
        ...log.meta,
        worker_id: log.workerId,
        task_id: log.taskId,
        timestamp: log.timestamp.toISOString(),
      },
    }))

    // Send batch
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({ signals }),
    })

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error')
      throw new Error(`API request failed: ${response.status} ${errorText}`)
    }
  }

  /**
   * Log to console for fallback
   */
  private logToConsole(entry: LogEntry): void {
    const timestamp = entry.timestamp.toISOString()
    const workerId = entry.workerId || 'unknown'
    const payload = entry.meta ? ` ${JSON.stringify(entry.meta)}` : ''
    const logMessage = `[${timestamp}] [${workerId}] ${entry.level.toUpperCase()} ${entry.message}${payload}`

    switch (entry.level) {
      case 'error':
        console.error(logMessage)
        break
      case 'warn':
        console.warn(logMessage)
        break
      case 'debug':
        console.debug(logMessage)
        break
      default:
        console.log(logMessage)
    }
  }

  /**
   * Schedule automatic flush
   */
  private scheduleFlush(): void {
    this.clearFlushTimer()
    this.flushTimer = setTimeout(() => {
      this.flush()
    }, this.config.bufferTimeoutMs)
  }

  /**
   * Clear flush timer
   */
  private clearFlushTimer(): void {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer)
      this.flushTimer = null
    }
  }

  /**
   * Shutdown the logger gracefully
   */
  async shutdown(): Promise<void> {
    if (this.isShuttingDown) {
      return
    }

    this.isShuttingDown = true
    this.clearFlushTimer()

    // Try to flush remaining logs
    try {
      await this.flush()
    } catch (error) {
      console.error('[StructuredLogger] Error during shutdown flush:', error)
    }
  }
}

/**
 * Child logger that adds context to all logs
 */
export class ChildLogger {
  constructor(
    private parent: StructuredLogger,
    private context: Record<string, any>
  ) {}

  private mergeContext(meta?: Record<string, unknown>): Record<string, unknown> {
    return { ...this.context, ...meta }
  }

  debug(message: string, meta?: Record<string, unknown>): void {
    this.parent.debug(message, this.mergeContext(meta))
  }

  info(message: string, meta?: Record<string, unknown>): void {
    this.parent.info(message, this.mergeContext(meta))
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    this.parent.warn(message, this.mergeContext(meta))
  }

  error(message: string, meta?: Record<string, unknown>): void {
    this.parent.error(message, this.mergeContext(meta))
  }

  log(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
    this.parent.log(level, message, this.mergeContext(meta))
  }
}

/**
 * Create a logger instance for a worker
 */
export function createWorkerLogger(workerId: string, apiKey?: string): StructuredLogger {
  return new StructuredLogger({
    workerId,
    apiKey: apiKey || process.env.AGENT_API_KEY,
    apiUrl: process.env.API_URL || 'http://localhost:3000',
    logLevel: (process.env.LOG_LEVEL as LogLevel) || 'info',
    maxBufferSize: parseInt(process.env.LOG_BUFFER_SIZE || '100', 10),
    bufferTimeoutMs: parseInt(process.env.LOG_BUFFER_TIMEOUT_MS || '30000', 10),
  })
}

/**
 * Type for compatibility with existing logger interface
 */
export type WorkerLogger = (
  level: 'info' | 'warn' | 'error',
  message: string,
  meta?: Record<string, unknown>
) => void

/**
 * Create a logger compatible with the existing interface
 */
export function createCompatibleLogger(logger: StructuredLogger): WorkerLogger {
  return (level: 'info' | 'warn' | 'error', message: string, meta?: Record<string, unknown>) => {
    logger.log(level, message, meta)
  }
}