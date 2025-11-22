import { randomUUID } from 'crypto'
import { createServer } from 'http'

import type { Database } from '@/lib/db/database.types'
import { db } from '@shared/db'
import { workerEnv } from '@shared/env'
import {
  type SuggestionTask,
  type SuggestionTaskLogger,
  processSuggestionTask,
} from '@shared/jobs/suggestion.service'
import {
  type FetcherTask,
  processFetcherTask,
} from '@shared/jobs/ado-sync.service'
import { processConsensusEvaluation, type ConsensusTask } from '@shared/jobs/consensus.service'
import {
  registerAgent as registerAgentQuery,
  markAgentOffline,
  updateHeartbeat,
  getAgentConfig,
} from '@/lib/db/queries/agents'
import { getAgentConfigForApi } from '@/lib/db/queries/agent-configs'
import {
  claimNextWorkerTask,
  completeWorkerTask,
  failWorkerTask,
  releaseStaleTasks as releaseStaleTasksQuery,
  type WorkerTaskType,
  type LoggerTask,
} from '@/lib/db/queries/worker-tasks'

import { OpenAIRateLimiter } from './rate-limiter'
import {
  createWorkerLogger,
  createCompatibleLogger,
  type StructuredLogger,
  type LogLevel
} from './structured-logger'

type AgentStatus = Database['public']['Enums']['agent_status']
type AgentType = Database['public']['Enums']['agent_type']
type WorkerTaskStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED'
type Json = Database['public']['Tables']['background_jobs']['Row']['payload'] // Will update when migration applied

export type ClaimedTask = {
  id: string
  type: WorkerTaskType
  payload: Json
  attempts: number
  maxAttempts: number
  lastError: string | null
}

type TaskHandler = (task: ClaimedTask, context: TaskContext) => Promise<void>

export interface TaskContext {
  workerId: string
  rateLimiter: OpenAIRateLimiter
  logger: SuggestionJobLogger
}

const {
  WORKER_ID: workerIdEnv,
  POLL_INTERVAL_MS,
  LOCK_TIMEOUT_MS,
  OPENAI_MAX_TOKENS_PER_MINUTE,
  OPENAI_MAX_REQUESTS_PER_MINUTE,
  OPENAI_MAX_COST_PER_HOUR,
  OPENAI_TOKEN_COST_PER_1K,
} = workerEnv

const WORKER_ID = workerIdEnv || `worker-${randomUUID().slice(0, 8)}`
const SHUTDOWN_GRACE_PERIOD_MS = 30_000
const MAX_RETRIES = 3
const HEARTBEAT_INTERVAL_MS = 30_000 // Send heartbeat every 30 seconds
const CONFIG_POLL_INTERVAL_MS = 30_000 // Check config changes every 30 seconds
const SYSTEM_WORKSPACE_ID = '00000000-0000-0000-0000-000000000000' // System workspace for global worker config

// Parse WORKER_TYPES from env (comma-separated) - defaults to SUGGESTION
const WORKER_TYPES_ENV = process.env.WORKER_TYPES || 'SUGGESTION'
const WORKER_TYPES = WORKER_TYPES_ENV.split(',').map(
  (t) => t.trim() as WorkerTaskType,
)

// Determine primary agent type (first type in list)
const AGENT_TYPE = (WORKER_TYPES[0] === 'FETCHER'
  ? 'FETCHER'
  : WORKER_TYPES[0] === 'LOGGER'
  ? 'LOGGER'
  : 'SUGGESTION') as AgentType

let isShuttingDown = false
let isProcessing = false
let isEnabled = true
let desiredConcurrency = 1 // Dynamic concurrency controlled by admin UI
let currentLogLevel: LogLevel = 'info' // Dynamic log level

const rateLimiter = new OpenAIRateLimiter({
  maxTokensPerMinute: OPENAI_MAX_TOKENS_PER_MINUTE,
  maxRequestsPerMinute: OPENAI_MAX_REQUESTS_PER_MINUTE,
  maxCostPerHour: OPENAI_MAX_COST_PER_HOUR,
  tokenCostPer1k: OPENAI_TOKEN_COST_PER_1K,
})

function safeStringify(v: unknown): string {
  try {
    return JSON.stringify(v)
  } catch {
    return '"[unserializable]"'
  }
}

// Initialize structured logger
const structuredLogger: StructuredLogger = createWorkerLogger(WORKER_ID)
const baseLogger: SuggestionTaskLogger = createCompatibleLogger(structuredLogger)

const taskHandlers = new Map<WorkerTaskType, TaskHandler>([
  ['SUGGESTION', createSuggestionHandler()],
  ['FETCHER', createFetcherHandler()],
  ['APPLY', createConsensusHandler()],
  ['LOGGER', createLoggerHandler()],
])

/**
 * Start a simple HTTP health check server
 */
function startHealthCheckServer() {
  const HEALTH_PORT = Number(process.env.HEALTH_PORT ?? 3001)

  const server = createServer((req, res) => {
    if (req.url === '/health') {
      const healthStatus = {
        status: 'healthy',
        workerId: WORKER_ID,
        agentType: AGENT_TYPE,
        workerTypes: WORKER_TYPES,
        enabled: isEnabled,
        isProcessing,
        rateLimit: rateLimiter.getStatus(),
        timestamp: new Date().toISOString(),
      }

      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(healthStatus))
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' })
      res.end('Not Found')
    }
  })

  server.listen(HEALTH_PORT, () => {
    baseLogger('info', `Health check server listening on port ${HEALTH_PORT}`)
  })

  return server
}

/**
 * Register this worker as an agent in the database
 */
async function registerAgent() {
  try {
    const agent = await registerAgentQuery({
      workerId: WORKER_ID,
      agentType: AGENT_TYPE,
      // Workers are global and process jobs for all workspaces
      // Using a system workspace ID as a placeholder
      workspaceId: SYSTEM_WORKSPACE_ID,
      metadata: {
        workerTypes: WORKER_TYPES,
        pid: process.pid,
      },
    })

    isEnabled = agent.enabled

    baseLogger('info', 'Agent registered', {
      workerId: WORKER_ID,
      type: AGENT_TYPE,
      enabled: isEnabled,
    })

    return agent
  } catch (error) {
    baseLogger('error', 'Failed to register agent', { error: serializeError(error) })
    throw error
  }
}

/**
 * Send heartbeat to update agent status
 */
async function sendHeartbeat() {
  try {
    const status: AgentStatus = isProcessing ? 'PROCESSING' : 'IDLE'
    await updateHeartbeat(WORKER_ID, status)
  } catch (error) {
    baseLogger('error', 'Failed to send heartbeat', { error: serializeError(error) })
  }
}

/**
 * Poll for configuration changes (enabled status, concurrency, and log level)
 */
async function pollConfig() {
  try {
    const agent = await getAgentConfig(WORKER_ID, AGENT_TYPE)
    if (!agent) {
      baseLogger('warn', 'Agent not found during config poll')
      return
    }

    // Check for enabled status changes
    if (agent.enabled !== isEnabled) {
      const previousState = isEnabled
      isEnabled = agent.enabled
      baseLogger('info', `Agent ${isEnabled ? 'enabled' : 'disabled'}`, {
        previous: previousState,
        current: isEnabled,
      })
    }

    // Check for concurrency changes
    if (agent.desiredConcurrency !== desiredConcurrency) {
      const previousConcurrency = desiredConcurrency
      desiredConcurrency = agent.desiredConcurrency
      baseLogger('info', `Concurrency updated`, {
        previous: previousConcurrency,
        current: desiredConcurrency,
      })
    }

    // Check for log level changes from agent_configs (system workspace)
    const agentConfig = await getAgentConfigForApi(SYSTEM_WORKSPACE_ID)
    if (agentConfig && agentConfig.log_level) {
      const newLogLevel = agentConfig.log_level as LogLevel
      if (newLogLevel !== currentLogLevel) {
        const previousLogLevel = currentLogLevel
        currentLogLevel = newLogLevel
        structuredLogger.setLogLevel(newLogLevel)
        baseLogger('info', `Log level updated`, {
          previous: previousLogLevel,
          current: currentLogLevel,
        })
      }
    }
  } catch (error) {
    baseLogger('error', 'Failed to poll config', { error: serializeError(error) })
  }
}

/**
 * Deregister agent on shutdown
 */
async function deregisterAgent() {
  try {
    await markAgentOffline(WORKER_ID, AGENT_TYPE)
    baseLogger('info', 'Agent deregistered')
  } catch (error) {
    baseLogger('error', 'Failed to deregister agent', { error: serializeError(error) })
  }
}

export async function startWorker() {
  baseLogger('info', 'Starting background worker', {
    workerId: WORKER_ID,
    agentType: AGENT_TYPE,
    workerTypes: WORKER_TYPES,
    pollInterval: POLL_INTERVAL_MS,
    lockTimeout: LOCK_TIMEOUT_MS,
  })

  // Start health check server
  const healthServer = startHealthCheckServer()

  // Register agent on startup
  await registerAgent()

  // Start heartbeat interval
  const heartbeatInterval = setInterval(() => {
    sendHeartbeat().catch((error) => {
      baseLogger('error', 'Heartbeat failed', { error: serializeError(error) })
    })
  }, HEARTBEAT_INTERVAL_MS)

  // Start config polling interval
  const configInterval = setInterval(() => {
    pollConfig().catch((error) => {
      baseLogger('error', 'Config poll failed', { error: serializeError(error) })
    })
  }, CONFIG_POLL_INTERVAL_MS)

  setupGracefulShutdown(healthServer, heartbeatInterval, configInterval)

  const pollInterval = Number(POLL_INTERVAL_MS)
  while (!isShuttingDown) {
    try {
      await processNextBatch()
      await sleep(pollInterval)
    } catch (error) {
      baseLogger('error', 'Worker loop error', { error: serializeError(error) })
      await sleep(pollInterval * 2)
    }
  }

  // Cleanup intervals
  clearInterval(heartbeatInterval)
  clearInterval(configInterval)

  // Deregister agent
  await deregisterAgent()

  baseLogger('info', 'Worker stopped')
}

async function processNextBatch() {
  await releaseStaleTasks()

  // Skip processing if agent is disabled or already processing
  if (!isEnabled || isProcessing) {
    return
  }

  const tasks = await claimTasks(desiredConcurrency)
  if (tasks.length === 0) {
    return
  }

  baseLogger('info', `Claimed ${tasks.length} task(s)`, {
    taskIds: tasks.map(t => t.id),
  })

  const context: TaskContext = {
    workerId: WORKER_ID,
    rateLimiter,
    logger: baseLogger,
  }

  isProcessing = true
  try {
    // Process tasks in parallel using Promise.allSettled
    // This ensures all tasks complete even if one fails
    const results = await Promise.allSettled(
      tasks.map(async (task) => {
        const taskLogger: SuggestionJobLogger = (level, message, meta) =>
          context.logger(level, message, { ...(meta ?? {}), taskId: task.id })

        await processTask(task, { ...context, logger: taskLogger })
      })
    )

    // Log any rejected promises
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        baseLogger('error', `Task ${tasks[index].id} failed during parallel execution`, {
          error: result.reason,
        })
      }
    })
  } catch (error) {
    throw error
  } finally {
    isProcessing = false
  }
}

export async function processTask(task: ClaimedTask, context: TaskContext) {
  const handler = taskHandlers.get(task.type)
  if (!handler) {
    throw new Error(`No handler registered for task type ${task.type}`)
  }

  const startedAt = Date.now()
  context.logger('info', `Processing task`, {
    attempts: task.attempts,
    maxAttempts: task.maxAttempts,
  })

  try {
    await handler(task, context)
    await completeWorkerTask(task.id)

    const durationMs = Date.now() - startedAt
    context.logger('info', `Task completed`, { durationMs })
  } catch (error) {
    await handleTaskError(task, error, context)
  }
}

function createSuggestionHandler(): TaskHandler {
  return async (task, context) => {
    const suggestionTask = task.payload as SuggestionTask | null
    if (!suggestionTask || !suggestionTask.candidateId) {
      throw new Error('Missing SuggestionTask or candidateId')
    }

    const result = await processSuggestionTask(suggestionTask, {
      workerId: context.workerId,
      logger: context.logger,
      rateLimiter: context.rateLimiter,
    })

    context.logger('info', 'Suggestion handler result', result)
  }
}

function createFetcherHandler(): TaskHandler {
  return async (task, context) => {
    const fetcherTask = (task.payload as FetcherTask | null) ?? null
    const result = await processFetcherTask(fetcherTask, {
      workerId: context.workerId,
      logger: context.logger,
    })

    if (!result.success) {
      throw new Error(result.error || 'Fetcher task failed')
    }

    context.logger('info', 'Fetcher task handler result', {
      imported: result.imported,
      updated: result.updated,
      skipped: result.skipped,
      fetched: result.fetched,
      runId: result.runId,
    })
  }
}

function createConsensusHandler(): TaskHandler {
  return async (task, context) => {
    const consensusTask = task.payload as ConsensusTask | null
    if (!consensusTask || !consensusTask.candidateId) {
      throw new Error('Missing ConsensusTask or candidateId')
    }

    const result = await processConsensusEvaluation(consensusTask)

    if (!result.success) {
      throw new Error(result.error || 'Consensus evaluation failed')
    }

    context.logger('info', 'Consensus handler result', {
      message: result.message,
    })
  }
}

function createLoggerHandler(): TaskHandler {
  return async (task, context) => {
    const loggerTask = task.payload as LoggerTask | null
    if (!loggerTask || !loggerTask.workspaceId) {
      throw new Error('Missing LoggerTask or workspaceId')
    }

    context.logger('info', 'Processing logger task', {
      action: loggerTask.action,
      workspaceId: loggerTask.workspaceId,
    })

    // Import cleanup function from agent-signals
    const { cleanupOldSignals } = await import('@/lib/db/queries/agent-signals')

    switch (loggerTask.action) {
      case 'CLEANUP':
        const deletedCount = await cleanupOldSignals(
          loggerTask.workspaceId,
          loggerTask.retentionDays || 7
        )
        context.logger('info', `Cleaned up ${deletedCount} old log entries`)
        break

      case 'AGGREGATE':
        // TODO: Implement log aggregation
        context.logger('info', 'Log aggregation not yet implemented')
        break

      case 'EXPORT':
        // TODO: Implement log export
        context.logger('info', 'Log export not yet implemented')
        break

      default:
        throw new Error(`Unknown logger action: ${payload.action}`)
    }
  }
}

export async function claimTasks(count: number): Promise<ClaimedTask[]> {
  const claimed: ClaimedTask[] = []

  try {
    // Claim tasks one at a time (Supabase doesn't support FOR UPDATE SKIP LOCKED in bulk)
    for (let i = 0; i < count; i++) {
      const task = await claimNextWorkerTask(WORKER_ID, WORKER_TYPES)
      if (!task) break // No more tasks available

      claimed.push({
        id: task.id,
        type: task.task_type as WorkerTaskType,
        payload: task.payload,
        attempts: task.attempts,
        maxAttempts: task.max_retry_attempts,
        lastError: task.last_error,
      })
    }
    return claimed
  } catch (error) {
    baseLogger('error', 'Failed to claim tasks', { error: serializeError(error) })
    return claimed // Return whatever we managed to claim
  }
}

async function releaseStaleTasks() {
  try {
    const released = await releaseStaleTasksQuery(Number(LOCK_TIMEOUT_MS))
    if (released > 0) {
      baseLogger('warn', `Released ${released} stale task(s)`)
    }
  } catch (error) {
    baseLogger('error', 'Failed to release stale tasks', { error: serializeError(error) })
  }
}

export async function handleTaskError(task: ClaimedTask, error: unknown, context: TaskContext) {
  const errorMessage = error instanceof Error ? error.message : 'Unknown error'
  context.logger('error', `Task failed`, { error: errorMessage })

  const maxAttempts = task.maxAttempts || MAX_RETRIES
  const shouldRetry = task.attempts < maxAttempts

  if (shouldRetry) {
    // Note: Retry logic with exponential backoff is handled by failWorkerTask() query helper
    context.logger('info', 'Task scheduled for retry', {
      attempts: task.attempts + 1,
      maxAttempts,
    })
  } else {
    context.logger('error', 'Task permanently failed', { attempts: task.attempts })
  }

  // failWorkerTask handles both retry and permanent failure cases
  await failWorkerTask(task.id, errorMessage)
}

function setupGracefulShutdown(
  healthServer: ReturnType<typeof createServer>,
  heartbeatInterval: NodeJS.Timeout,
  configInterval: NodeJS.Timeout,
) {
  const shutdown = async (signal: string) => {
    if (isShuttingDown) {
      return
    }

    baseLogger('warn', `Received ${signal}, shutting down gracefully`)
    isShuttingDown = true

    // Clear intervals immediately to stop background activity
    clearInterval(heartbeatInterval)
    clearInterval(configInterval)

    const shutdownStart = Date.now()
    while (isProcessing && Date.now() - shutdownStart < SHUTDOWN_GRACE_PERIOD_MS) {
      baseLogger('info', `Waiting for active job to complete`)
      await sleep(1000)
    }

    if (isProcessing) {
      baseLogger('warn', `Force shutdown with job still active`)
    }

    // Close health check server
    healthServer.close(() => {
      baseLogger('info', 'Health check server closed')
    })

    // No disconnect needed for Supabase (handles connection pooling automatically)
    process.exit(0)
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGUSR2', () => shutdown('SIGUSR2'))
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function serializeError(error: unknown) {
  if (error instanceof Error) {
    return { name: error.name, message: error.message, stack: error.stack }
  }
  return { message: String(error) }
}

if (process.env.NODE_ENV !== 'test') {
  startWorker().catch((error) => {
    baseLogger('error', 'Fatal worker error', { error: serializeError(error) })
    process.exit(1)
  })
}
