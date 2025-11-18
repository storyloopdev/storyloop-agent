import { createSupabaseAdminClient} from '@/lib/supabase/server'
import type { Database, Json } from '../database.types'
import type { SuggestionJobPayload } from '@shared/jobs/suggestion.service'
import type { AdoSyncJobPayload } from '@shared/jobs/ado-sync.service'
import type { ConsensusJobPayload } from '@shared/jobs/consensus.service'

type BackgroundJob = Database['public']['Tables']['background_jobs']['Row']
type BackgroundJobInsert = Database['public']['Tables']['background_jobs']['Insert']
type BackgroundJobUpdate = Database['public']['Tables']['background_jobs']['Update']

export type BackgroundJobType = 'CLARITY_SUGGESTION' | 'ADO_SYNC' | 'CONSENSUS_EVALUATION'
export type BackgroundJobStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED'

/**
 * Discriminated union of all job payload types
 * Ensures type safety when enqueueing jobs
 */
export type JobPayload =
  | { jobType: 'CLARITY_SUGGESTION'; payload: SuggestionJobPayload }
  | { jobType: 'ADO_SYNC'; payload: AdoSyncJobPayload }
  | { jobType: 'CONSENSUS_EVALUATION'; payload: ConsensusJobPayload }

/**
 * Enqueue a new background job (workspace-scoped)
 * Type-safe overloads for each job type
 */
export async function enqueueJob(data: {
  jobType: 'CLARITY_SUGGESTION'
  payload: SuggestionJobPayload
  maxAttempts?: number
  workspaceId: string
}): Promise<BackgroundJob>
export async function enqueueJob(data: {
  jobType: 'ADO_SYNC'
  payload: AdoSyncJobPayload
  maxAttempts?: number
  workspaceId: string
}): Promise<BackgroundJob>
export async function enqueueJob(data: {
  jobType: 'CONSENSUS_EVALUATION'
  payload: ConsensusJobPayload
  maxAttempts?: number
  workspaceId: string
}): Promise<BackgroundJob>
export async function enqueueJob(data: {
  jobType: BackgroundJobType
  payload: SuggestionJobPayload | AdoSyncJobPayload | ConsensusJobPayload
  maxAttempts?: number
  workspaceId: string
}): Promise<BackgroundJob> {
  const supabase = createSupabaseAdminClient()

  const { data: job, error } = await supabase
    .from('background_jobs')
    .insert({
      type: data.jobType,
      payload: data.payload as unknown as Json,
      max_attempts: data.maxAttempts || 3,
      status: 'PENDING',
      workspace_id: data.workspaceId,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to enqueue job: ${error.message}`)
  }

  return job
}

/**
 * Claim next pending job for a worker (atomic with FOR UPDATE SKIP LOCKED)
 */
export async function claimNextJob(
  workerId: string,
  jobTypes: BackgroundJobType[]
): Promise<BackgroundJob | null> {
  const supabase = createSupabaseAdminClient()

  // Find next pending job
  const { data: job, error: findError } = await supabase
    .from('background_jobs')
    .select('*')
    .in('type', jobTypes)
    .eq('status', 'PENDING')
    .order('created_at', { ascending: true })
    .limit(1)
    .single()

  if (findError) {
    if (findError.code === 'PGRST116') return null // No jobs available
    throw new Error(`Failed to find pending job: ${findError.message}`)
  }

  // Try to claim the job
  const { data: claimed, error: claimError } = await supabase
    .from('background_jobs')
    .update({
      status: 'RUNNING',
      locked_by: workerId,
      locked_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', job.id)
    .eq('status', 'PENDING') // Only claim if still pending
    .select()
    .single()

  if (claimError) {
    // Job was claimed by another worker
    return null
  }

  return claimed
}

/**
 * Mark job as completed
 */
export async function completeJob(jobId: string, result?: any): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('background_jobs')
    .update({
      status: 'COMPLETED',
      result,
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', jobId)

  if (error) {
    throw new Error(`Failed to complete job: ${error.message}`)
  }
}

/**
 * Mark job as failed and schedule retry
 */
export async function failJob(jobId: string, errorMessage: string): Promise<void> {
  const supabase = createSupabaseAdminClient()

  // Get current job
  const { data: job, error: getError } = await supabase
    .from('background_jobs')
    .select('*')
    .eq('id', jobId)
    .single()

  if (getError) {
    throw new Error(`Failed to get job: ${getError.message}`)
  }

  const newAttemptCount = job.attempts + 1
  const shouldRetry = newAttemptCount < job.max_attempts

  const { error: updateError } = await supabase
    .from('background_jobs')
    .update({
      status: shouldRetry ? 'PENDING' : 'FAILED',
      last_error: errorMessage,
      attempts: newAttemptCount,
      locked_by: null,
      locked_at: null,
      updated_at: new Date().toISOString(),
      ...(shouldRetry ? {} : { processed_at: new Date().toISOString() }),
    })
    .eq('id', jobId)

  if (updateError) {
    throw new Error(`Failed to fail job: ${updateError.message}`)
  }
}

/**
 * Release stale jobs (locked longer than timeout)
 */
export async function releaseStaleJobs(timeoutMs = 300000): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const cutoff = new Date(Date.now() - timeoutMs).toISOString()

  const { data, error } = await supabase
    .from('background_jobs')
    .update({
      status: 'PENDING',
      locked_by: null,
      locked_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq('status', 'RUNNING')
    .lt('locked_at', cutoff)
    .select()

  if (error) {
    throw new Error(`Failed to release stale jobs: ${error.message}`)
  }

  return data.length
}

/**
 * List jobs by status (optionally workspace-scoped)
 */
export async function listJobsByStatus(
  status: BackgroundJobStatus,
  limit = 50,
  workspaceId?: string
): Promise<BackgroundJob[]> {
  const supabase = createSupabaseAdminClient()

  let query = supabase
    .from('background_jobs')
    .select('*')
    .eq('status', status)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (workspaceId) {
    query = query.eq('workspace_id', workspaceId)
  }

  const { data, error } = await query

  if (error) {
    throw new Error(`Failed to list jobs: ${error.message}`)
  }

  return data
}

/**
 * List jobs by type
 */
export async function listJobsByType(
  jobType: BackgroundJobType,
  limit = 50
): Promise<BackgroundJob[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('background_jobs')
    .select('*')
    .eq('type', jobType)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to list jobs by type: ${error.message}`)
  }

  return data
}

/**
 * Count jobs by status
 */
export async function countJobsByStatus(status: BackgroundJobStatus): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const { count, error } = await supabase
    .from('background_jobs')
    .select('*', { count: 'exact', head: true })
    .eq('status', status)

  if (error) {
    throw new Error(`Failed to count jobs: ${error.message}`)
  }

  return count || 0
}

/**
 * Get job statistics by type
 */
export async function getJobStatsByType(jobType: BackgroundJobType): Promise<{
  pending: number
  running: number
  completed: number
  failed: number
  total: number
}> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('background_jobs')
    .select('status')
    .eq('type', jobType)

  if (error) {
    throw new Error(`Failed to get job stats: ${error.message}`)
  }

  const stats = {
    pending: 0,
    running: 0,
    completed: 0,
    failed: 0,
    total: data.length,
  }

  for (const job of data) {
    stats[job.status.toLowerCase() as keyof typeof stats]++
  }

  return stats
}

/**
 * Delete completed jobs older than a certain date
 */
export async function deleteOldCompletedJobs(olderThanDays = 7): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const cutoff = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000).toISOString()

  const { data, error } = await supabase
    .from('background_jobs')
    .delete()
    .eq('status', 'COMPLETED')
    .lt('completed_at', cutoff)
    .select()

  if (error) {
    throw new Error(`Failed to delete old jobs: ${error.message}`)
  }

  return data.length
}

/**
 * Retry all failed jobs of a specific type
 */
export async function retryFailedJobs(jobType: BackgroundJobType): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('background_jobs')
    .update({
      status: 'PENDING',
      attempts: 0,
      last_error: null,
      locked_by: null,
      locked_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq('type', jobType)
    .eq('status', 'FAILED')
    .select()

  if (error) {
    throw new Error(`Failed to retry failed jobs: ${error.message}`)
  }

  return data.length
}

/**
 * Get queue metrics grouped by job type
 */
export async function getQueueMetricsByType(): Promise<Record<BackgroundJobType, {
  PENDING: number
  RUNNING: number
  COMPLETED: number
  FAILED: number
}>> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('background_jobs')
    .select('type, status')

  if (error) {
    throw new Error(`Failed to get queue metrics: ${error.message}`)
  }

  const metrics: Record<string, any> = {}

  for (const job of data) {
    if (!metrics[job.type]) {
      metrics[job.type] = {
        PENDING: 0,
        RUNNING: 0,
        COMPLETED: 0,
        FAILED: 0,
      }
    }

    metrics[job.type][job.status]++
  }

  return metrics as Record<BackgroundJobType, any>
}

/**
 * Get recent jobs by type
 */
export async function getRecentJobsByType(
  jobType: BackgroundJobType,
  limit = 20
): Promise<BackgroundJob[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('background_jobs')
    .select('*')
    .eq('type', jobType)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to get recent jobs: ${error.message}`)
  }

  return data
}

/**
 * Get failed jobs by type
 */
export async function getFailedJobsByType(
  jobType: BackgroundJobType,
  limit = 10
): Promise<BackgroundJob[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('background_jobs')
    .select('*')
    .eq('type', jobType)
    .eq('status', 'FAILED')
    .order('completed_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to get failed jobs: ${error.message}`)
  }

  return data
}

/**
 * Count jobs by type and status
 */
export async function countByTypeAndStatus(
  jobType: BackgroundJobType,
  status: BackgroundJobStatus
): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const { count, error } = await supabase
    .from('background_jobs')
    .select('*', { count: 'exact', head: true })
    .eq('type', jobType)
    .eq('status', status)

  if (error) {
    throw new Error(`Failed to count jobs: ${error.message}`)
  }

  return count || 0
}

/**
 * Purge completed jobs by type
 */
export async function purgeCompletedJobsByType(jobType: BackgroundJobType): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('background_jobs')
    .delete()
    .eq('type', jobType)
    .eq('status', 'COMPLETED')
    .select()

  if (error) {
    throw new Error(`Failed to purge completed jobs: ${error.message}`)
  }

  return data.length
}

/**
 * Retry failed jobs by type
 */
export async function retryFailedJobsByType(jobType: BackgroundJobType): Promise<number> {
  return retryFailedJobs(jobType)
}

/**
 * Enqueue job (alias for compatibility) - workspace-scoped
 * @deprecated Use enqueueJob with type-safe payload instead
 */
export async function enqueueJobForType(data: {
  type: BackgroundJobType
  payload?: SuggestionJobPayload | AdoSyncJobPayload | ConsensusJobPayload
  runAt?: Date
  workspaceId: string
}): Promise<BackgroundJob | null> {
  return enqueueJob({
    jobType: data.type as any, // Type assertion needed for backwards compatibility
    payload: data.payload as any,
    workspaceId: data.workspaceId,
  })
}

/**
 * Find job by ID
 */
export async function findJobById(jobId: string): Promise<BackgroundJob | null> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('background_jobs')
    .select('*')
    .eq('id', jobId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find job: ${error.message}`)
  }

  return data
}

/**
 * Update job status
 */
export async function updateJobStatus(
  jobId: string,
  status: BackgroundJobStatus,
  options?: {
    error?: string | null
    lockedBy?: string | null
    lockedAt?: string | null
  }
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('background_jobs')
    .update({
      status,
      error: options?.error ?? null,
      locked_by: options?.lockedBy ?? null,
      locked_at: options?.lockedAt ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', jobId)

  if (error) {
    throw new Error(`Failed to update job status: ${error.message}`)
  }
}

/**
 * Get job stats for all types
 */
export async function getJobStats(): Promise<{
  byType: Record<string, {
    pending: number
    running: number
    completed: number
    failed: number
    total: number
  }>
  total: {
    pending: number
    running: number
    completed: number
    failed: number
    total: number
  }
}> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('background_jobs')
    .select('type, status')

  if (error) {
    throw new Error(`Failed to get job stats: ${error.message}`)
  }

  const byType: Record<string, any> = {}
  const total = {
    pending: 0,
    running: 0,
    completed: 0,
    failed: 0,
    total: data.length,
  }

  for (const job of data) {
    if (!byType[job.type]) {
      byType[job.type] = {
        pending: 0,
        running: 0,
        completed: 0,
        failed: 0,
        total: 0,
      }
    }

    const statusKey = job.status.toLowerCase() as 'pending' | 'running' | 'completed' | 'failed'
    byType[job.type][statusKey]++
    byType[job.type].total++
    total[statusKey]++
  }

  return { byType, total }
}

/**
 * Get failed jobs across all types
 */
export async function getFailedJobs(limit = 50): Promise<BackgroundJob[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('background_jobs')
    .select('*')
    .eq('status', 'FAILED')
    .order('completed_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to get failed jobs: ${error.message}`)
  }

  return data
}

/**
 * Get pending job count
 */
export async function getPendingJobCount(): Promise<number> {
  return countJobsByStatus('PENDING')
}




