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
import {
  claimNextJob,
  completeJob,
  failJob,
  releaseStaleJobs as releaseStaleJobsQuery,
} from '@/lib/db/queries/background-jobs'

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
let desiredConcurrency = 1 // Dynamic concurrency controlled by admin UI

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
      // Workers are global and process jobs for all workspaces
      // Using a system workspace ID as a placeholder
      workspaceId: '00000000-0000-0000-0000-000000000000',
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
 * Poll for configuration changes (enabled status and concurrency)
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

  const jobs = await claimJobs(desiredConcurrency)
  if (jobs.length === 0) {
    return
  }

  baseLogger('info', `Claimed ${jobs.length} job(s)`, {
    jobIds: jobs.map(j => j.id),
  })

  const context: JobContext = {
    workerId: WORKER_ID,
    rateLimiter,
    logger: baseLogger,
  }

  isProcessing = true
  try {
    // Process jobs in parallel using Promise.allSettled
    // This ensures all jobs complete even if one fails
    const results = await Promise.allSettled(
      jobs.map(async (job) => {
        const jobLogger: SuggestionJobLogger = (level, message, meta) =>
          context.logger(level, message, { ...(meta ?? {}), jobId: job.id })

        await processJob(job, { ...context, logger: jobLogger })
      })
    )

    // Log any rejected promises
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        baseLogger('error', `Job ${jobs[index].id} failed during parallel execution`, {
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
    await completeJob(job.id)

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
  const claimed: ClaimedJob[] = []

  try {
    // Claim jobs one at a time (Supabase doesn't support FOR UPDATE SKIP LOCKED in bulk)
    for (let i = 0; i < count; i++) {
      const job = await claimNextJob(WORKER_ID, WORKER_TYPES)
      if (!job) break // No more jobs available

      claimed.push({
        id: job.id,
        type: job.type,
        payload: job.payload,
        attempts: job.attempts,
        maxAttempts: job.max_attempts,
        lastError: job.last_error,
      })
    }
    return claimed
  } catch (error) {
    baseLogger('error', 'Failed to claim jobs', { error: serializeError(error) })
    return claimed // Return whatever we managed to claim
  }
}

async function releaseStaleJobs() {
  try {
    const released = await releaseStaleJobsQuery(Number(LOCK_TIMEOUT_MS))
    if (released > 0) {
      baseLogger('warn', `Released ${released} stale job(s)`)
    }
  } catch (error) {
    baseLogger('error', 'Failed to release stale jobs', { error: serializeError(error) })
  }
}

export async function handleJobError(job: ClaimedJob, error: unknown, context: JobContext) {
  const errorMessage = error instanceof Error ? error.message : 'Unknown error'
  context.logger('error', `Job failed`, { error: errorMessage })

  const maxAttempts = job.maxAttempts || MAX_RETRIES
  const shouldRetry = job.attempts < maxAttempts

  if (shouldRetry) {
    // Note: Retry logic with exponential backoff is handled by failJob() query helper
    context.logger('info', 'Job scheduled for retry', {
      attempts: job.attempts + 1,
      maxAttempts,
    })
  } else {
    context.logger('error', 'Job permanently failed', { attempts: job.attempts })
  }

  // failJob handles both retry and permanent failure cases
  await failJob(job.id, errorMessage)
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
