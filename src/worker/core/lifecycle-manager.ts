import type { Database } from '@/lib/db/database.types'
import { registerAgent, markAgentOffline } from '@/lib/db/queries/agents'
import { Logger } from './interfaces'

type AgentType = Database['public']['Enums']['agent_type']

/**
 * Lifecycle manager handles worker startup and shutdown coordination
 *
 * Responsibilities:
 * - Agent registration/deregistration
 * - Graceful shutdown signal handling
 * - Grace period management for active jobs
 */
export class LifecycleManager {
  private shutdownHandlers: Array<() => Promise<void>> = []
  private isShuttingDown = false

  constructor(
    private readonly workerId: string,
    private readonly agentType: AgentType,
    private readonly shutdownGracePeriodMs: number,
    private readonly logger: Logger,
    private readonly workerTypes: string[],
  ) {}

  /**
   * Register worker as an agent in the database
   *
   * @returns Initial enabled status from database
   */
  async register(): Promise<boolean> {
    try {
      const agent = await registerAgent({
        workerId: this.workerId,
        agentType: this.agentType,
        // Workers are global and process jobs for all organizations
        // Using a system organization ID as a placeholder
        organizationId: '00000000-0000-0000-0000-000000000000',
        metadata: {
          workerTypes: this.workerTypes,
          pid: process.pid,
        },
      })

      this.logger.info('Agent registered', {
        workerId: this.workerId,
        type: this.agentType,
        enabled: agent.enabled,
      })

      return agent.enabled
    } catch (error) {
      this.logger.error('Failed to register agent', { error })
      throw error
    }
  }

  /**
   * Deregister worker from database
   */
  async deregister(): Promise<void> {
    try {
      await markAgentOffline(this.workerId, this.agentType)
      this.logger.info('Agent deregistered')
    } catch (error) {
      this.logger.error('Failed to deregister agent', { error })
    }
  }

  /**
   * Register a handler to be called during shutdown
   *
   * Handlers are called in reverse order of registration (LIFO)
   */
  onShutdown(handler: () => Promise<void>): void {
    this.shutdownHandlers.unshift(handler)
  }

  /**
   * Setup graceful shutdown handlers for SIGTERM/SIGINT/SIGUSR2
   *
   * @param isProcessingCheck - Function that returns true if jobs are currently processing
   */
  setupGracefulShutdown(isProcessingCheck: () => boolean): void {
    const shutdown = async (signal: string) => {
      if (this.isShuttingDown) {
        return
      }

      this.logger.warn(`Received ${signal}, shutting down gracefully`)
      this.isShuttingDown = true

      // Wait for active jobs to complete (up to grace period)
      const shutdownStart = Date.now()
      while (isProcessingCheck() && Date.now() - shutdownStart < this.shutdownGracePeriodMs) {
        this.logger.info('Waiting for active job to complete')
        await this.sleep(1000)
      }

      if (isProcessingCheck()) {
        this.logger.warn('Force shutdown with job still active')
      }

      // Execute shutdown handlers in order
      for (const handler of this.shutdownHandlers) {
        try {
          await handler()
        } catch (error) {
          this.logger.error('Shutdown handler failed', { error })
        }
      }

      // Deregister agent
      await this.deregister()

      this.logger.info('Graceful shutdown complete')
      process.exit(0)
    }

    process.on('SIGTERM', () => shutdown('SIGTERM'))
    process.on('SIGINT', () => shutdown('SIGINT'))
    process.on('SIGUSR2', () => shutdown('SIGUSR2'))
  }

  /**
   * Check if shutdown has been requested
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
