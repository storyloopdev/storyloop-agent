import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@shared/db', () => ({
  db: {
    backgroundJob: {
      update: vi.fn(),
    },
  },
}))

import type { Database } from '@/lib/db/database.types'
import { db } from '@shared/db'

type BackgroundJobStatus = Database['public']['Enums']['background_job_status']
type BackgroundJobType = Database['public']['Enums']['background_job_type']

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
      type: 'CLARITY_SUGGESTION' as BackgroundJobType,
      payload: { candidateId: 'cand-1' },
      attempts: 1,
      maxAttempts: 3,
      lastError: null,
    }

    await handleJobError(job, new Error('temporary failure'), context)

    expect(db.backgroundJob.update).toHaveBeenCalledWith({
      where: { id: job.id },
      data: expect.objectContaining({
        status: 'PENDING' as BackgroundJobStatus,
        lastError: 'temporary failure',
        runAt: expect.any(Date),
      }),
    })
  })

  it('marks job failed when max attempts exceeded', async () => {
    const job: ClaimedJob = {
      id: 'job-final',
      type: 'CLARITY_SUGGESTION' as BackgroundJobType,
      payload: { candidateId: 'cand-1' },
      attempts: 3,
      maxAttempts: 3,
      lastError: null,
    }

    await handleJobError(job, new Error('permanent failure'), context)

    expect(db.backgroundJob.update).toHaveBeenCalledWith({
      where: { id: job.id },
      data: expect.objectContaining({
        status: 'FAILED' as BackgroundJobStatus,
        lastError: 'permanent failure',
        processedAt: expect.any(Date),
      }),
    })
  })
})

