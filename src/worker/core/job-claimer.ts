// @ts-nocheck - Using $queryRaw for atomic job claiming
import type { Database } from '@/lib/db/database.types'
import { db } from '@shared/db'
import { Logger } from './interfaces'

type BackgroundJobStatus = Database['public']['Enums']['background_job_status']
type BackgroundJobType = Database['public']['Enums']['background_job_type']
type Json = Database['public']['Tables']['background_jobs']['Row']['payload']

/**
 * Represents a job claimed by the worker for processing
 */
export interface ClaimedJob {
  id: string
  type: BackgroundJobType
  payload: Json
  attempts: number
  maxAttempts: number
  lastError: string | null
}

/**
 * Job claimer handles atomic job claiming from the database
 *
 * Uses PostgreSQL's FOR UPDATE SKIP LOCKED for distributed lock-free claiming.
 * Multiple workers can safely claim jobs concurrently without conflicts.
 */
export class JobClaimer {
  constructor(
    private readonly workerId: string,
    private readonly logger: Logger,
  ) {}

  /**
   * Claim up to `count` pending jobs atomically
   *
   * @param count - Maximum number of jobs to claim
   * @param workerTypes - Job types this worker can handle
   * @returns Array of claimed jobs (may be less than count if fewer jobs available)
   */
  async claimJobs(count: number, workerTypes: BackgroundJobType[]): Promise<ClaimedJob[]> {
    if (count <= 0) {
      return []
    }

    if (workerTypes.length === 0) {
      this.logger.warn('No worker types specified, cannot claim jobs')
      return []
    }

    const now = new Date()

    try {
      // Use parameterized ANY() for type filtering (safer than string concatenation)
      // Also filter out jobs that have exceeded maxAttempts
      const jobs = await db.$queryRaw<ClaimedJob[]>`
        WITH candidates AS (
          SELECT id FROM "BackgroundJob"
          WHERE status = ${BackgroundJobStatus.PENDING}::"BackgroundJobStatus"
            AND "runAt" <= ${now}
            AND type = ANY(${workerTypes}::"BackgroundJobType"[])
            AND attempts < "maxAttempts"
          ORDER BY "runAt" ASC
          LIMIT ${count}
          FOR UPDATE SKIP LOCKED
        )
        UPDATE "BackgroundJob"
        SET
          status = ${BackgroundJobStatus.RUNNING}::"BackgroundJobStatus",
          "lockedAt" = ${now},
          "lockedBy" = ${this.workerId},
          attempts = attempts + 1,
          "updatedAt" = ${now}
        WHERE id IN (SELECT id FROM candidates)
        RETURNING id, type, payload, attempts, "maxAttempts", "lastError"
      `

      if (jobs.length > 0) {
        this.logger.debug(`Claimed ${jobs.length} job(s)`, {
          jobIds: jobs.map(j => j.id),
          types: jobs.map(j => j.type),
        })
      }

      return jobs
    } catch (error) {
      this.logger.error('Failed to claim jobs', { error })
      return []
    }
  }

  /**
   * Release stale jobs that have been locked longer than the timeout
   *
   * This handles crash recovery - if a worker dies mid-processing, its locked
   * jobs will be released after the timeout expires.
   *
   * @param lockTimeoutMs - Lock timeout in milliseconds
   */
  async releaseStaleJobs(lockTimeoutMs: number): Promise<number> {
    const staleThreshold = new Date(Date.now() - lockTimeoutMs)

    try {
      const result = await db.backgroundJob.updateMany({
        where: {
          status: BackgroundJobStatus.RUNNING,
          lockedAt: { lt: staleThreshold },
        },
        data: {
          status: BackgroundJobStatus.PENDING,
          lockedAt: null,
          lockedBy: null,
          lastError: 'Job lock expired (worker may have crashed)',
          updatedAt: new Date(),
        },
      })

      if (result.count > 0) {
        this.logger.warn(`Released ${result.count} stale job(s)`, {
          staleThresholdMs: lockTimeoutMs,
        })
      }

      return result.count
    } catch (error) {
      this.logger.error('Failed to release stale jobs', { error })
      return 0
    }
  }
}
