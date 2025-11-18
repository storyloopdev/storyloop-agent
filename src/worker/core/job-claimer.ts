import type { Database } from '@/lib/db/database.types'
import { db } from '@shared/db'
import { Logger } from './interfaces'

type BackgroundJobStatus = Database['public']['Enums']['background_job_status']
type BackgroundJobType = Database['public']['Enums']['background_job_type']
type Json = Database['public']['Tables']['background_jobs']['Row']['payload']

// Status constants for type safety
const JobStatus = {
  PENDING: 'PENDING' as BackgroundJobStatus,
  RUNNING: 'RUNNING' as BackgroundJobStatus,
}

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
    const supabase = db()

    try {
      // Note: Supabase doesn't support FOR UPDATE SKIP LOCKED directly,
      // so we use a two-step approach with status checking to avoid conflicts

      // Step 1: Find candidate jobs
      const { data: candidates, error: selectError } = await supabase
        .from('background_jobs')
        .select('id, attempts, max_attempts')
        .eq('status', JobStatus.PENDING)
        .lte('run_at', now.toISOString())
        .in('type', workerTypes)
        .order('run_at', { ascending: true })
        .limit(count)

      if (selectError) {
        throw selectError
      }

      if (!candidates || candidates.length === 0) {
        return []
      }

      // Filter out jobs that have exceeded maxAttempts
      const validCandidates = candidates.filter(c => c.attempts < c.max_attempts)
      if (validCandidates.length === 0) {
        return []
      }

      // Step 2: Attempt to claim the jobs atomically
      // We need to update each job individually to increment attempts properly
      const claimedJobs: ClaimedJob[] = []

      for (const candidate of validCandidates) {
        const { data: job, error: updateError } = await supabase
          .from('background_jobs')
          .update({
            status: JobStatus.RUNNING,
            locked_at: now.toISOString(),
            locked_by: this.workerId,
            attempts: candidate.attempts + 1,
            updated_at: now.toISOString(),
          })
          .eq('id', candidate.id)
          .eq('status', JobStatus.PENDING) // Double-check status hasn't changed
          .select('id, type, payload, attempts, max_attempts, last_error')
          .single()

        if (!updateError && job) {
          claimedJobs.push({
            id: job.id,
            type: job.type as BackgroundJobType,
            payload: job.payload,
            attempts: job.attempts,
            maxAttempts: job.max_attempts,
            lastError: job.last_error,
          })
        }
      }

      if (claimedJobs.length > 0) {
        this.logger.debug(`Claimed ${claimedJobs.length} job(s)`, {
          jobIds: claimedJobs.map(j => j.id),
          types: claimedJobs.map(j => j.type),
        })
      }

      return claimedJobs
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
    const supabase = db()

    try {
      const { data: staleJobs, error } = await supabase
        .from('background_jobs')
        .update({
          status: JobStatus.PENDING,
          locked_at: null,
          locked_by: null,
          last_error: 'Job lock expired (worker may have crashed)',
          updated_at: new Date().toISOString(),
        })
        .eq('status', JobStatus.RUNNING)
        .lt('locked_at', staleThreshold.toISOString())
        .select('id')

      if (error) {
        throw error
      }

      const count = staleJobs?.length || 0

      if (count > 0) {
        this.logger.warn(`Released ${count} stale job(s)`, {
          staleThresholdMs: lockTimeoutMs,
        })
      }

      return count
    } catch (error) {
      this.logger.error('Failed to release stale jobs', { error })
      return 0
    }
  }
}
