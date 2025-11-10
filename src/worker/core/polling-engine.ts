import { Logger } from './interfaces'

/**
 * Polling engine manages the main worker loop
 *
 * Handles:
 * - Periodic polling with configurable interval
 * - Error handling and retry backoff
 * - Graceful shutdown coordination
 */
export class PollingEngine {
  private isShuttingDown = false
  private isPolling = false

  constructor(
    private readonly pollIntervalMs: number,
    private readonly logger: Logger,
  ) {}

  /**
   * Start polling loop
   *
   * @param onPoll - Callback to execute on each poll cycle
   * @returns Promise that resolves when shutdown complete
   */
  async start(onPoll: () => Promise<void>): Promise<void> {
    this.logger.info('Starting polling loop', {
      pollIntervalMs: this.pollIntervalMs,
    })

    this.isPolling = true

    while (!this.isShuttingDown) {
      try {
        await onPoll()
        await this.sleep(this.pollIntervalMs)
      } catch (error) {
        this.logger.error('Poll cycle error', { error })
        // Backoff: wait twice as long after error
        await this.sleep(this.pollIntervalMs * 2)
      }
    }

    this.isPolling = false
    this.logger.info('Polling loop stopped')
  }

  /**
   * Signal shutdown and wait for current poll to complete
   */
  async stop(): Promise<void> {
    if (this.isShuttingDown) {
      return
    }

    this.logger.info('Stopping polling engine')
    this.isShuttingDown = true

    // Wait for current poll cycle to complete
    while (this.isPolling) {
      await this.sleep(100)
    }

    this.logger.info('Polling engine stopped')
  }

  /**
   * Check if currently shutting down
   */
  isShutdownRequested(): boolean {
    return this.isShuttingDown
  }

  /**
   * Sleep for specified milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }
}
