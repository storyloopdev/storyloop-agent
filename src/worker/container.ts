import { WorkerConfig } from './core/worker-config'
import { ConsoleLogger } from './observability/console-logger'
import { ExponentialBackoffRetry } from './strategies/exponential-backoff-retry'
import { OpenAIRateLimiter } from './rate-limiting/openai-rate-limiter'
import { NoOpRateLimiter } from './rate-limiting/no-op-rate-limiter'
import { ClaritySuggestionPlugin } from './plugins/clarity-suggestion'
import { AdoSyncPlugin } from './plugins/ado-sync'
import { JobClaimer } from './core/job-claimer'
import { JobExecutor } from './core/job-executor'
import { PollingEngine } from './core/polling-engine'
import { HeartbeatManager } from './core/heartbeat-manager'
import { LifecycleManager } from './core/lifecycle-manager'
import { HealthCheckServer } from './health/health-check-server'
import { PluginRegistry } from './core/plugin-registry'
import { Logger } from './core/interfaces'

/**
 * Dependency Injection Container
 *
 * Builds and wires up all worker components with their dependencies.
 * Follows the composition root pattern - all object creation happens here.
 */
export class WorkerContainer {
  private config!: WorkerConfig
  private logger!: Logger
  private pluginRegistry!: PluginRegistry
  private openaiRateLimiter!: OpenAIRateLimiter
  private heartbeatManager!: HeartbeatManager

  /**
   * Build and configure all worker components
   */
  async build(): Promise<{
    config: WorkerConfig
    logger: Logger
    jobClaimer: JobClaimer
    jobExecutor: JobExecutor
    pollingEngine: PollingEngine
    heartbeatManager: HeartbeatManager
    lifecycleManager: LifecycleManager
    healthCheckServer: HealthCheckServer
    pluginRegistry: PluginRegistry
  }> {
    // Configuration
    this.config = new WorkerConfig()
    this.logger = new ConsoleLogger({}, this.config.workerId)

    this.logger.info('Building worker container', {
      config: this.config.toString(),
    })

    // Plugin Registry
    this.pluginRegistry = new PluginRegistry(this.logger.child({ component: 'plugin-registry' }))

    // Retry Strategy (shared by all plugins)
    const retryStrategy = new ExponentialBackoffRetry(
      1000, // base delay 1s
      60000, // max delay 60s
      3 // max 3 attempts
    )

    // Rate Limiters
    this.openaiRateLimiter = new OpenAIRateLimiter(this.config.rateLimitConfig)
    const noopRateLimiter = new NoOpRateLimiter()

    // Register Plugins
    const clarityPlugin = new ClaritySuggestionPlugin(
      this.openaiRateLimiter,
      retryStrategy,
      3, // max concurrency
      300_000 // 5 min timeout
    )

    const adoSyncPlugin = new AdoSyncPlugin(
      retryStrategy,
      1, // max concurrency (one at a time)
      600_000 // 10 min timeout
    )

    await this.pluginRegistry.register(clarityPlugin)
    await this.pluginRegistry.register(adoSyncPlugin)

    // Core Components
    const jobClaimer = new JobClaimer(
      this.config.workerId,
      this.logger.child({ component: 'job-claimer' })
    )

    const jobExecutor = new JobExecutor(
      this.config.workerId,
      this.logger.child({ component: 'job-executor' }),
      this.pluginRegistry.getPluginMap()
    )

    const pollingEngine = new PollingEngine(
      this.config.pollIntervalMs,
      this.logger.child({ component: 'polling-engine' })
    )

    this.heartbeatManager = new HeartbeatManager(
      this.config.workerId,
      this.config.agentType,
      this.config.heartbeatIntervalMs,
      this.config.configPollIntervalMs,
      this.logger.child({ component: 'heartbeat' })
    )

    const lifecycleManager = new LifecycleManager(
      this.config.workerId,
      this.config.agentType,
      this.config.shutdownGracePeriodMs,
      this.logger.child({ component: 'lifecycle' }),
      this.config.workerTypes.map(String)
    )

    const healthCheckServer = new HealthCheckServer(
      this.config.healthPort,
      this.logger.child({ component: 'health-check' }),
      () => this.getHealthStatus()
    )

    this.logger.info('Worker container built successfully')

    return {
      config: this.config,
      logger: this.logger,
      jobClaimer,
      jobExecutor,
      pollingEngine,
      heartbeatManager: this.heartbeatManager,
      lifecycleManager,
      healthCheckServer,
      pluginRegistry: this.pluginRegistry,
    }
  }

  /**
   * Get health status for health check endpoint
   * Note: activeJobs is not tracked here as it's managed by the Worker class.
   * The Worker class tracks job count at runtime but that state is not available
   * to the container which only builds the components.
   */
  private getHealthStatus() {
    return {
      status: 'healthy' as const,
      workerId: this.config.workerId,
      agentType: this.config.agentType,
      workerTypes: this.config.workerTypes.map(String),
      enabled: this.heartbeatManager.isAgentEnabled(),
      concurrency: this.config.maxConcurrentJobs,
      rateLimit: this.openaiRateLimiter.getStatus(),
      timestamp: new Date().toISOString(),
    }
  }
}
