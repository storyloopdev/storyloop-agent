import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@shared/db', () => ({
  prisma: {
    backgroundJob: {
      update: vi.fn(),
    },
  },
}))

import { BackgroundJobStatus, BackgroundJobType } from '@prisma/client'

import { prisma } from '@shared/db'

import { OpenAIRateLimiter } from './rate-limiter'
import {
  type ClaimedJob,
  type JobContext,
  handleJobError,
} from './job-worker'

describe('handleJobError', () => {
  const logger = vi.fn()
  const context: JobContext = {
    workerId: 'worker-test',
    rateLimiter: new OpenAIRateLimiter(),
    logger,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('reschedules job with retry when attempts remain', async () => {
    const job: ClaimedJob = {
      id: 'job-1',
      type: BackgroundJobType.CLARITY_SUGGESTION,
      payload: { candidateId: 'cand-1' },
      attempts: 1,
      maxAttempts: 3,
      lastError: null,
    }

    await handleJobError(job, new Error('temporary failure'), context)

    expect(prisma.backgroundJob.update).toHaveBeenCalledWith({
      where: { id: job.id },
      data: expect.objectContaining({
        status: BackgroundJobStatus.PENDING,
        lastError: 'temporary failure',
        runAt: expect.any(Date),
      }),
    })
  })

  it('marks job failed when max attempts exceeded', async () => {
    const job: ClaimedJob = {
      id: 'job-final',
      type: BackgroundJobType.CLARITY_SUGGESTION,
      payload: { candidateId: 'cand-1' },
      attempts: 3,
      maxAttempts: 3,
      lastError: null,
    }

    await handleJobError(job, new Error('permanent failure'), context)

    expect(prisma.backgroundJob.update).toHaveBeenCalledWith({
      where: { id: job.id },
      data: expect.objectContaining({
        status: BackgroundJobStatus.FAILED,
        lastError: 'permanent failure',
        processedAt: expect.any(Date),
      }),
    })
  })
})

