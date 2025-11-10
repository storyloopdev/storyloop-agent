import { WorkerContainer } from './container'
import { Worker } from './core/worker'

/**
 * Bootstrap the worker system
 *
 * Creates the DI container, builds all components, and starts the worker.
 * This is the composition root - all dependency wiring happens here.
 */
export async function bootstrap(): Promise<Worker> {
  const container = new WorkerContainer()

  const {
    config,
    logger,
    jobClaimer,
    jobExecutor,
    pollingEngine,
    heartbeatManager,
    lifecycleManager,
    healthCheckServer,
    pluginRegistry,
  } = await container.build()

  const worker = new Worker(
    config,
    logger,
    jobClaimer,
    jobExecutor,
    pollingEngine,
    heartbeatManager,
    lifecycleManager,
    healthCheckServer,
    pluginRegistry
  )

  return worker
}

/**
 * Start the worker (entry point for production)
 */
export async function start(): Promise<void> {
  try {
    const worker = await bootstrap()
    await worker.start()
  } catch (error) {
    console.error('Fatal worker error:', error)
    process.exit(1)
  }
}
