import { WorkerConfig } from './worker-config'
import { JobClaimer } from './job-claimer'
import { JobExecutor } from './job-executor'
import { PollingEngine } from './polling-engine'
import { HeartbeatManager } from './heartbeat-manager'
import { LifecycleManager } from './lifecycle-manager'
import { HealthCheckServer } from '../health/health-check-server'
import { PluginRegistry } from './plugin-registry'
import { Logger } from './interfaces'

/**
 * Main Worker orchestrator
 *
 * Coordinates all worker components to create a functioning job processing system.
 * This is the top-level class that ties everything together.
 */
export class Worker {
  private isProcessing = false
  private activeJobCount = 0

  constructor(
    private readonly config: WorkerConfig,
    private readonly logger: Logger,
    private readonly jobClaimer: JobClaimer,
    private readonly jobExecutor: JobExecutor,
    private readonly pollingEngine: PollingEngine,
    private readonly heartbeatManager: HeartbeatManager,
    private readonly lifecycleManager: LifecycleManager,
    private readonly healthCheckServer: HealthCheckServer,
    private readonly pluginRegistry: PluginRegistry,
  ) {}

  /**
   * Start the worker
   */
  async start(): Promise<void> {
    this.logger.info('Starting worker', {
      workerId: this.config.workerId,
      agentType: this.config.agentType,
      workerTypes: this.config.workerTypes,
      pollInterval: this.config.pollIntervalMs,
      maxConcurrent: this.config.maxConcurrentJobs,
    })

    // Register agent with database
    await this.lifecycleManager.register()

    // Start health check server
    this.healthCheckServer.start()

    // Register shutdown handlers
    this.lifecycleManager.onShutdown(async () => {
      this.logger.info('Shutting down worker components')

      // Stop accepting new jobs
      await this.pollingEngine.stop()

      // Stop heartbeat
      this.heartbeatManager.stop()

      // Unregister all plugins
      await this.pluginRegistry.unregisterAll()

      // Stop health check
      await this.healthCheckServer.stop()
    })

    // Setup graceful shutdown
    this.lifecycleManager.setupGracefulShutdown(() => this.isProcessing)

    // Start heartbeat
    this.heartbeatManager.start()

    // Start polling loop
    await this.pollingEngine.start(async () => {
      await this.pollCycle()
    })
  }

  /**
   * Single poll cycle
   */
  private async pollCycle(): Promise<void> {
    // Release stale jobs from crashed workers
    await this.jobClaimer.releaseStaleJobs(this.config.lockTimeoutMs)

    // Skip if agent is disabled
    if (!this.heartbeatManager.isAgentEnabled()) {
      return
    }

    // Skip if already at max concurrency
    if (this.activeJobCount >= this.config.maxConcurrentJobs) {
      return
    }

    // Calculate how many jobs we can claim
    const availableSlots = this.config.maxConcurrentJobs - this.activeJobCount

    // Claim jobs
    const jobs = await this.jobClaimer.claimJobs(availableSlots, this.config.workerTypes)

    if (jobs.length === 0) {
      return
    }

    // Process each job concurrently
    const processPromises = jobs.map(async (job) => {
      this.activeJobCount++
      this.isProcessing = true
      this.heartbeatManager.setProcessing(true)

      try {
        await this.jobExecutor.execute(job)
      } finally {
        this.activeJobCount--

        // Update processing status
        if (this.activeJobCount === 0) {
          this.isProcessing = false
          this.heartbeatManager.setProcessing(false)
        }
      }
    })

    // Wait for all jobs to complete
    await Promise.all(processPromises)
  }

  /**
   * Stop the worker
   */
  async stop(): Promise<void> {
    this.logger.info('Stopping worker')
    await this.pollingEngine.stop()
  }
}
