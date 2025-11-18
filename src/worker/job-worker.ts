import { randomUUID } from 'crypto'
import { createServer } from 'http'

import type { Database } from '@/lib/db/database.types'
import { db } from '@shared/db'
import { workerEnv } from '@shared/env'
import {
  type SuggestionJobPayload,
  type SuggestionJobLogger,
  processSuggestionJob,
} from '@shared/jobs/suggestion.service'
import {
  type AdoSyncJobPayload,
  processAdoSyncJob,
} from '@shared/jobs/ado-sync.service'
import { processConsensusEvaluation, type ConsensusJobPayload } from '@shared/jobs/consensus.service'
import {
  registerAgent as registerAgentQuery,
  markAgentOffline,
  updateHeartbeat,
  getAgentConfig,
} from '@/lib/db/queries/agents'

import { OpenAIRateLimiter } from './rate-limiter'

type AgentStatus = Database['public']['Enums']['agent_status']
type AgentType = Database['public']['Enums']['agent_type']
type BackgroundJobStatus = Database['public']['Enums']['background_job_status']
type BackgroundJobType = Database['public']['Enums']['background_job_type']
type Json = Database['public']['Tables']['background_jobs']['Row']['payload']

export type ClaimedJob = {
  id: string
  type: BackgroundJobType
  payload: Json
  attempts: number
  maxAttempts: number
  lastError: string | null
}

type JobHandler = (job: ClaimedJob, context: JobContext) => Promise<void>

export interface JobContext {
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

// Parse WORKER_TYPES from env (comma-separated) - defaults to CLARITY_SUGGESTION
const WORKER_TYPES_ENV = process.env.WORKER_TYPES || 'CLARITY_SUGGESTION'
const WORKER_TYPES = WORKER_TYPES_ENV.split(',').map(
  (t) => t.trim() as BackgroundJobType,
)

// Determine primary agent type (first type in list)
const AGENT_TYPE = (WORKER_TYPES[0] === 'ADO_SYNC'
  ? 'ADO_SYNC'
  : 'CLARITY_SUGGESTION') as AgentType

let isShuttingDown = false
let isProcessing = false
let isEnabled = true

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

const baseLogger: SuggestionJobLogger = (level, message, meta) => {
  const timestamp = new Date().toISOString()
  const payload = meta ? ` ${safeStringify(meta)}` : ''
  const entry = `[${timestamp}] [${WORKER_ID}] ${level.toUpperCase()} ${message}${payload}`

  if (level === 'error') {
    console.error(entry)
  } else if (level === 'warn') {
    console.warn(entry)
  } else {
    console.log(entry)
  }
}

const jobHandlers = new Map<BackgroundJobType, JobHandler>([
  ['CLARITY_SUGGESTION', createSuggestionHandler()],
  ['ADO_SYNC', createAdoSyncHandler()],
  ['CONSENSUS_EVALUATION', createConsensusHandler()],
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
      // Workers are global and process jobs for all organizations
      // Using a system organization ID as a placeholder
      organizationId: '00000000-0000-0000-0000-000000000000',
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
 * Poll for configuration changes (enabled status)
 */
async function pollConfig() {
  try {
    const agent = await getAgentConfig(WORKER_ID, AGENT_TYPE)
    if (!agent) {
      baseLogger('warn', 'Agent not found during config poll')
      return
    }

    if (agent.enabled !== isEnabled) {
      const previousState = isEnabled
      isEnabled = agent.enabled
      baseLogger('info', `Agent ${isEnabled ? 'enabled' : 'disabled'}`, {
        previous: previousState,
        current: isEnabled,
      })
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
  await releaseStaleJobs()

  // Skip processing if agent is disabled or already processing
  if (!isEnabled || isProcessing) {
    return
  }

  const jobs = await claimJobs(1)
  if (jobs.length === 0) {
    return
  }

  const job = jobs[0]
  baseLogger('info', `Claimed job ${job.id}`)

  const context: JobContext = {
    workerId: WORKER_ID,
    rateLimiter,
    logger: baseLogger,
  }

  const jobLogger: SuggestionJobLogger = (level, message, meta) =>
    context.logger(level, message, { ...(meta ?? {}), jobId: job.id })

  isProcessing = true
  try {
    await processJob(job, { ...context, logger: jobLogger })
  } catch (error) {
    throw error
  } finally {
    isProcessing = false
  }
}

export async function processJob(job: ClaimedJob, context: JobContext) {
  const handler = jobHandlers.get(job.type)
  if (!handler) {
    throw new Error(`No handler registered for job type ${job.type}`)
  }

  const startedAt = Date.now()
  context.logger('info', `Processing job`, {
    attempts: job.attempts,
    maxAttempts: job.maxAttempts,
  })

  try {
    await handler(job, context)

    // TODO: Convert to Supabase query
    // await db.backgroundJob.update({
    //   where: { id: job.id },
    //   data: {
    //     status: BackgroundJobStatus.COMPLETED,
    //     processedAt: new Date(),
    //     lockedAt: null,
    //     lockedBy: null,
    //     updatedAt: new Date(),
    //   },
    // })

    const durationMs = Date.now() - startedAt
    context.logger('info', `Job completed`, { durationMs })
  } catch (error) {
    await handleJobError(job, error, context)
  }
}

function createSuggestionHandler(): JobHandler {
  return async (job, context) => {
    const payload = job.payload as SuggestionJobPayload | null
    if (!payload || !payload.candidateId) {
      throw new Error('Missing SuggestionJobPayload or candidateId')
    }

    const result = await processSuggestionJob(payload, {
      workerId: context.workerId,
      logger: context.logger,
      rateLimiter: context.rateLimiter,
    })

    context.logger('info', 'Suggestion handler result', result)
  }
}

function createAdoSyncHandler(): JobHandler {
  return async (job, context) => {
    const payload = (job.payload as AdoSyncJobPayload | null) ?? null
    const result = await processAdoSyncJob(payload, {
      workerId: context.workerId,
      logger: context.logger,
    })

    if (!result.success) {
      throw new Error(result.error || 'ADO sync failed')
    }

    context.logger('info', 'ADO sync handler result', {
      imported: result.imported,
      updated: result.updated,
      skipped: result.skipped,
      fetched: result.fetched,
      runId: result.runId,
    })
  }
}

function createConsensusHandler(): JobHandler {
  return async (job, context) => {
    const payload = job.payload as ConsensusJobPayload | null
    if (!payload || !payload.candidateId) {
      throw new Error('Missing ConsensusJobPayload or candidateId')
    }

    const result = await processConsensusEvaluation(payload)

    if (!result.success) {
      throw new Error(result.error || 'Consensus evaluation failed')
    }

    context.logger('info', 'Consensus handler result', {
      message: result.message,
    })
  }
}

export async function claimJobs(count: number): Promise<ClaimedJob[]> {
  // TODO: Convert to Supabase query - for now return empty to get build working
  return []

  // const now = new Date()
  // try {
  //   // Use parameterized ANY() for type filtering (safer than string concatenation)
  //   const jobs = await db.$queryRaw<ClaimedJob[]>`
  //     WITH candidates AS (
  //       SELECT id FROM "BackgroundJob"
  //       WHERE status = ${BackgroundJobStatus.PENDING}::"BackgroundJobStatus"
  //         AND "runAt" <= ${now}
  //         AND type = ANY(${WORKER_TYPES}::"BackgroundJobType"[])
  //         AND attempts < "maxAttempts"
  //       ORDER BY "runAt" ASC
  //       LIMIT ${count}
  //       FOR UPDATE SKIP LOCKED
  //     )
  //     UPDATE "BackgroundJob"
  //     SET
  //       status = ${BackgroundJobStatus.RUNNING}::"BackgroundJobStatus",
  //       "lockedAt" = ${now},
  //       "lockedBy" = ${WORKER_ID},
  //       attempts = attempts + 1,
  //       "updatedAt" = ${now}
  //     WHERE id IN (SELECT id FROM candidates)
  //     RETURNING id, type, payload, attempts, "maxAttempts", "lastError"
  //   `
  //   return jobs
  // } catch (error) {
  //   baseLogger('error', 'Failed to claim jobs', { error: serializeError(error) })
  //   return []
  // }
}

async function releaseStaleJobs() {
  // TODO: Convert to Supabase query
  return

  // const lockTimeout = Number(LOCK_TIMEOUT_MS)
  // const staleThreshold = new Date(Date.now() - lockTimeout)
  // try {
  //   const released = await db.backgroundJob.updateMany({
  //     where: {
  //       status: BackgroundJobStatus.RUNNING,
  //       lockedAt: { lt: staleThreshold },
  //     },
  //     data: {
  //       status: BackgroundJobStatus.PENDING,
  //       lockedAt: null,
  //       lockedBy: null,
  //       lastError: 'Job lock expired (worker may have crashed)',
  //       updatedAt: new Date(),
  //     },
  //   })
  //   if (released.count > 0) {
  //     baseLogger('warn', `Released ${released.count} stale job(s)`)
  //   }
  // } catch (error) {
  //   baseLogger('error', 'Failed to release stale jobs', { error: serializeError(error) })
  // }
}

export async function handleJobError(job: ClaimedJob, error: unknown, context: JobContext) {
  const errorMessage = error instanceof Error ? error.message : 'Unknown error'
  context.logger('error', `Job failed`, { error: errorMessage })

  // TODO: Convert to Supabase queries
  // const maxAttempts = job.maxAttempts || MAX_RETRIES
  // const shouldRetry = job.attempts < maxAttempts
  // if (shouldRetry) {
  //   // Exponential backoff with jitter to reduce thundering herd
  //   const base = 1000
  //   const cap = 60_000
  //   const pow = Math.min(cap, base * Math.pow(2, job.attempts - 1))
  //   const jitter = Math.floor(Math.random() * 0.2 * pow)
  //   const delayMs = pow + jitter
  //   const retryAt = new Date(Date.now() + delayMs)
  //   await db.backgroundJob.update({
  //     where: { id: job.id },
  //     data: {
  //       status: BackgroundJobStatus.PENDING,
  //       lastError: errorMessage,
  //       runAt: retryAt,
  //       lockedAt: null,
  //       lockedBy: null,
  //       updatedAt: new Date(),
  //     },
  //   })
  //   context.logger('info', 'Job scheduled for retry', {
  //     attempts: job.attempts + 1,
  //     maxAttempts,
  //     retryAt: retryAt.toISOString(),
  //   })
  // } else {
  //   await db.backgroundJob.update({
  //     where: { id: job.id },
  //     data: {
  //       status: BackgroundJobStatus.FAILED,
  //       lastError: errorMessage,
  //       processedAt: new Date(),
  //       lockedAt: null,
  //       lockedBy: null,
  //       updatedAt: new Date(),
  //     },
  //   })
  //   context.logger('error', 'Job permanently failed', { attempts: job.attempts })
  // }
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

    // TODO: No disconnect needed for Supabase
    // await db.$disconnect()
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
