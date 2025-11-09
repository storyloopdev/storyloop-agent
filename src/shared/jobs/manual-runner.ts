import { BackgroundJobStatus, BackgroundJobType } from '@prisma/client'

import { backgroundJobRepository } from '@shared/repositories/background-job.repository'

import {
  type SuggestionJobPayload,
  type SuggestionJobLogger,
  processSuggestionJob,
} from './suggestion.service'

const MAX_JOBS_PER_TICK = 5
const MAX_BACKOFF_MS = 60_000

export async function processPendingClaritySuggestionJobs(
  logger?: SuggestionJobLogger
): Promise<void> {
  for (let processed = 0; processed < MAX_JOBS_PER_TICK; processed += 1) {
    const job = await backgroundJobRepository.claimNextPending([BackgroundJobType.CLARITY_SUGGESTION])
    if (!job) {
      break
    }

    const payload = job.payload as SuggestionJobPayload | null

    if (!payload?.candidateId) {
      logger?.('error', `Invalid payload for job ${job.id}`, { jobId: job.id })
      await backgroundJobRepository.updateStatus(job.id, BackgroundJobStatus.COMPLETED, {
        lastError: 'Invalid payload',
      })
      continue
    }

    try {
      const result = await processSuggestionJob(payload, {
        logger: (level, message, meta) => logger?.(level, message, { ...meta, jobId: job.id }),
        generateClarityIfMissing: false,
      })

      if (result.status === 'created') {
        logger?.('info', `Job ${job.id} completed`, { suggestionId: result.suggestionId })
      } else {
        logger?.('info', `Job ${job.id} skipped`, { reason: result.reason })
      }

      await backgroundJobRepository.updateStatus(job.id, BackgroundJobStatus.COMPLETED, {
        lastError: null,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected error processing job'
      const shouldRetry = job.attempts < job.maxAttempts

      logger?.('error', `Job ${job.id} failed`, { error: message })

      if (shouldRetry) {
        const retryDelayMs = calculateRetryDelay(job.attempts)
        const retryAt = new Date(Date.now() + retryDelayMs)
        await backgroundJobRepository.markFailed(job.id, message, { retryAt })
      } else {
        await backgroundJobRepository.markFailed(job.id, message)
      }
    }
  }
}

function calculateRetryDelay(attempts: number): number {
  return Math.min(1000 * Math.pow(2, attempts), MAX_BACKOFF_MS)
}

