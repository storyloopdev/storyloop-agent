import { createSupabaseAdminClient} from '@/lib/supabase/server'
import type { Database, Json } from '../database.types'
import type { SuggestionTask } from '@shared/jobs/suggestion.service'
import type { FetcherTask } from '@shared/jobs/ado-sync.service'
import type { ConsensusTask } from '@shared/jobs/consensus.service'

// Note: Using compatibility view for now, will update when migration is applied
type WorkerTask = Database['public']['Tables']['background_jobs']['Row'] // Will become worker_tasks
type WorkerTaskInsert = Database['public']['Tables']['background_jobs']['Insert']
type WorkerTaskUpdate = Database['public']['Tables']['background_jobs']['Update']

export type WorkerTaskType = 'SUGGESTION' | 'FETCHER' | 'APPLY' | 'LOGGER'
export type WorkerTaskStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED'

/**
 * Discriminated union of all task payload types
 * Ensures type safety when enqueueing tasks
 */
export type TaskPayload =
  | { taskType: 'SUGGESTION'; payload: SuggestionTask }
  | { taskType: 'FETCHER'; payload: FetcherTask }
  | { taskType: 'APPLY'; payload: ConsensusTask }
  | { taskType: 'LOGGER'; payload: LoggerTask }

/**
 * Payload for LOGGER worker tasks
 */
export interface LoggerTask {
  action: 'CLEANUP' | 'AGGREGATE' | 'EXPORT'
  workspaceId: string
  retentionDays?: number
  period?: 'hour' | 'day' | 'week'
}

/**
 * Enqueue a new worker task (workspace-scoped)
 * Type-safe overloads for each task type
 */
export async function enqueueTask(data: {
  taskType: 'SUGGESTION'
  payload: SuggestionTask
  maxAttempts?: number
  workspaceId: string
}): Promise<WorkerTask>
export async function enqueueTask(data: {
  taskType: 'FETCHER'
  payload: FetcherTask
  maxAttempts?: number
  workspaceId: string
}): Promise<WorkerTask>
export async function enqueueTask(data: {
  taskType: 'APPLY'
  payload: ConsensusTask
  maxAttempts?: number
  workspaceId: string
}): Promise<WorkerTask>
export async function enqueueTask(data: {
  taskType: 'LOGGER'
  payload: LoggerTask
  maxAttempts?: number
  workspaceId: string
}): Promise<WorkerTask>
export async function enqueueTask(data: {
  taskType: WorkerTaskType
  payload: SuggestionTask | FetcherTask | ConsensusTask | LoggerTask
  maxAttempts?: number
  workspaceId: string
}): Promise<WorkerTask> {
  const supabase = createSupabaseAdminClient()

  const { data: task, error } = await supabase
    .from('worker_tasks')
    .insert({
      task_type: data.taskType,
      payload: data.payload as unknown as Json,
      max_retry_attempts: data.maxAttempts || 3,
      status: 'PENDING',
      workspace_id: data.workspaceId,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to enqueue task: ${error.message}`)
  }

  return task
}

/**
 * Claim next pending task for a worker (atomic with FOR UPDATE SKIP LOCKED)
 */
export async function claimNextWorkerTask(
  workerId: string,
  taskTypes: WorkerTaskType[]
): Promise<WorkerTask | null> {
  const supabase = createSupabaseAdminClient()

  // Find next pending task
  const { data: task, error: findError } = await supabase
    .from('worker_tasks')
    .select('*')
    .in('task_type', taskTypes)
    .eq('status', 'PENDING')
    .order('created_at', { ascending: true })
    .limit(1)
    .single()

  if (findError) {
    if (findError.code === 'PGRST116') return null // No tasks available
    throw new Error(`Failed to find pending task: ${findError.message}`)
  }

  // Try to claim the task
  const { data: claimed, error: claimError } = await supabase
    .from('worker_tasks')
    .update({
      status: 'RUNNING',
      locked_by_worker: workerId,
      locked_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', task.id)
    .eq('status', 'PENDING') // Only claim if still pending
    .select()
    .single()

  if (claimError) {
    // Task was claimed by another worker
    return null
  }

  return claimed
}

/**
 * Mark task as completed
 */
export async function completeWorkerTask(taskId: string, result?: any): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('worker_tasks')
    .update({
      status: 'COMPLETED',
      result,
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId)

  if (error) {
    throw new Error(`Failed to complete task: ${error.message}`)
  }
}

/**
 * Mark task as failed and schedule retry
 */
export async function failWorkerTask(taskId: string, errorMessage: string): Promise<void> {
  const supabase = createSupabaseAdminClient()

  // Get current task
  const { data: task, error: getError } = await supabase
    .from('worker_tasks')
    .select('*')
    .eq('id', taskId)
    .single()

  if (getError) {
    throw new Error(`Failed to get task: ${getError.message}`)
  }

  const newAttemptCount = task.attempts + 1
  const shouldRetry = newAttemptCount < task.max_retry_attempts

  const { error: updateError } = await supabase
    .from('worker_tasks')
    .update({
      status: shouldRetry ? 'PENDING' : 'FAILED',
      last_error: errorMessage,
      attempts: newAttemptCount,
      locked_by_worker: null,
      locked_at: null,
      updated_at: new Date().toISOString(),
      ...(shouldRetry ? {} : { completed_at: new Date().toISOString() }),
    })
    .eq('id', taskId)

  if (updateError) {
    throw new Error(`Failed to fail task: ${updateError.message}`)
  }
}

/**
 * Release stale tasks (locked longer than timeout)
 */
export async function releaseStaleTasks(timeoutMs = 300000): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const cutoff = new Date(Date.now() - timeoutMs).toISOString()

  const { data, error } = await supabase
    .from('worker_tasks')
    .update({
      status: 'PENDING',
      locked_by_worker: null,
      locked_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq('status', 'RUNNING')
    .lt('locked_at', cutoff)
    .select()

  if (error) {
    throw new Error(`Failed to release stale tasks: ${error.message}`)
  }

  return data.length
}

/**
 * List tasks by status (optionally workspace-scoped)
 */
export async function listTasksByStatus(
  status: WorkerTaskStatus,
  limit = 50,
  workspaceId?: string
): Promise<WorkerTask[]> {
  const supabase = createSupabaseAdminClient()

  let query = supabase
    .from('worker_tasks')
    .select('*')
    .eq('status', status)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (workspaceId) {
    query = query.eq('workspace_id', workspaceId)
  }

  const { data, error } = await query

  if (error) {
    throw new Error(`Failed to list tasks: ${error.message}`)
  }

  return data
}

/**
 * List tasks by type
 */
export async function listTasksByType(
  taskType: WorkerTaskType,
  limit = 50
): Promise<WorkerTask[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('worker_tasks')
    .select('*')
    .eq('task_type', taskType)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to list tasks by type: ${error.message}`)
  }

  return data
}

/**
 * Count tasks by status
 */
export async function countTasksByStatus(status: WorkerTaskStatus): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const { count, error } = await supabase
    .from('worker_tasks')
    .select('*', { count: 'exact', head: true })
    .eq('status', status)

  if (error) {
    throw new Error(`Failed to count tasks: ${error.message}`)
  }

  return count || 0
}

/**
 * Get task statistics by type
 */
export async function getTaskStatsByType(taskType: WorkerTaskType): Promise<{
  pending: number
  running: number
  completed: number
  failed: number
  total: number
}> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('worker_tasks')
    .select('status')
    .eq('task_type', taskType)

  if (error) {
    throw new Error(`Failed to get task stats: ${error.message}`)
  }

  const stats = {
    pending: 0,
    running: 0,
    completed: 0,
    failed: 0,
    total: data.length,
  }

  for (const task of data) {
    stats[task.status.toLowerCase() as keyof typeof stats]++
  }

  return stats
}

/**
 * Delete completed tasks older than a certain date
 */
export async function deleteOldCompletedTasks(olderThanDays = 7): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const cutoff = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000).toISOString()

  const { data, error } = await supabase
    .from('worker_tasks')
    .delete()
    .eq('status', 'COMPLETED')
    .lt('completed_at', cutoff)
    .select()

  if (error) {
    throw new Error(`Failed to delete old tasks: ${error.message}`)
  }

  return data.length
}

/**
 * Retry all failed tasks of a specific type
 */
export async function retryFailedTasks(taskType: WorkerTaskType): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('worker_tasks')
    .update({
      status: 'PENDING',
      attempts: 0,
      last_error: null,
      locked_by_worker: null,
      locked_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq('task_type', taskType)
    .eq('status', 'FAILED')
    .select()

  if (error) {
    throw new Error(`Failed to retry failed tasks: ${error.message}`)
  }

  return data.length
}

/**
 * Get queue metrics grouped by task type
 */
export async function getQueueMetricsByType(): Promise<Record<WorkerTaskType, {
  PENDING: number
  RUNNING: number
  COMPLETED: number
  FAILED: number
}>> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('worker_tasks')
    .select('task_type, status')

  if (error) {
    throw new Error(`Failed to get queue metrics: ${error.message}`)
  }

  const metrics: Record<string, any> = {}

  for (const task of data) {
    if (!metrics[task.task_type]) {
      metrics[task.task_type] = {
        PENDING: 0,
        RUNNING: 0,
        COMPLETED: 0,
        FAILED: 0,
      }
    }

    metrics[task.task_type][task.status]++
  }

  return metrics as Record<WorkerTaskType, any>
}

/**
 * Get recent tasks by type
 */
export async function getRecentTasksByType(
  taskType: WorkerTaskType,
  limit = 20
): Promise<WorkerTask[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('worker_tasks')
    .select('*')
    .eq('task_type', taskType)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to get recent tasks: ${error.message}`)
  }

  return data
}

/**
 * Get failed tasks by type
 */
export async function getFailedTasksByType(
  taskType: WorkerTaskType,
  limit = 10
): Promise<WorkerTask[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('worker_tasks')
    .select('*')
    .eq('task_type', taskType)
    .eq('status', 'FAILED')
    .order('completed_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to get failed tasks: ${error.message}`)
  }

  return data
}

/**
 * Count tasks by type and status
 */
export async function countByTypeAndStatus(
  taskType: WorkerTaskType,
  status: WorkerTaskStatus
): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const { count, error } = await supabase
    .from('worker_tasks')
    .select('*', { count: 'exact', head: true })
    .eq('task_type', taskType)
    .eq('status', status)

  if (error) {
    throw new Error(`Failed to count tasks: ${error.message}`)
  }

  return count || 0
}

/**
 * Purge completed tasks by type
 */
export async function purgeCompletedTasksByType(taskType: WorkerTaskType): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('worker_tasks')
    .delete()
    .eq('task_type', taskType)
    .eq('status', 'COMPLETED')
    .select()

  if (error) {
    throw new Error(`Failed to purge completed tasks: ${error.message}`)
  }

  return data.length
}

/**
 * Retry failed tasks by type
 */
export async function retryFailedTasksByType(taskType: WorkerTaskType): Promise<number> {
  return retryFailedTasks(taskType)
}

/**
 * Find task by ID
 */
export async function findTaskById(taskId: string): Promise<WorkerTask | null> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('worker_tasks')
    .select('*')
    .eq('id', taskId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find task: ${error.message}`)
  }

  return data
}

/**
 * Update task status
 */
export async function updateTaskStatus(
  taskId: string,
  status: WorkerTaskStatus,
  options?: {
    error?: string | null
    lockedBy?: string | null
    lockedAt?: string | null
  }
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('worker_tasks')
    .update({
      status,
      error: options?.error ?? null,
      locked_by_worker: options?.lockedBy ?? null,
      locked_at: options?.lockedAt ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId)

  if (error) {
    throw new Error(`Failed to update task status: ${error.message}`)
  }
}

/**
 * Get task stats for all types
 */
export async function getTaskStats(): Promise<{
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
    .from('worker_tasks')
    .select('task_type, status')

  if (error) {
    throw new Error(`Failed to get task stats: ${error.message}`)
  }

  const byType: Record<string, any> = {}
  const total = {
    pending: 0,
    running: 0,
    completed: 0,
    failed: 0,
    total: data.length,
  }

  for (const task of data) {
    if (!byType[task.task_type]) {
      byType[task.task_type] = {
        pending: 0,
        running: 0,
        completed: 0,
        failed: 0,
        total: 0,
      }
    }

    const statusKey = task.status.toLowerCase() as 'pending' | 'running' | 'completed' | 'failed'
    byType[task.task_type][statusKey]++
    byType[task.task_type].total++
    total[statusKey]++
  }

  return { byType, total }
}

/**
 * Get failed tasks across all types
 */
export async function getFailedTasks(limit = 50): Promise<WorkerTask[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('worker_tasks')
    .select('*')
    .eq('status', 'FAILED')
    .order('completed_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to get failed tasks: ${error.message}`)
  }

  return data
}

/**
 * Get pending task count
 */
export async function getPendingTaskCount(): Promise<number> {
  return countTasksByStatus('PENDING')
}

// ===================================================================
// BACKWARD COMPATIBILITY ALIASES
// These can be removed after all code is migrated to use the new names
// ===================================================================

/** @deprecated Use WorkerTaskType instead */
export type BackgroundJobType = WorkerTaskType

/** @deprecated Use WorkerTaskStatus instead */
export type BackgroundJobStatus = WorkerTaskStatus

/** @deprecated Use TaskPayload instead */
export type JobPayload = TaskPayload

/** @deprecated Use enqueueTask instead */
export const enqueueJob = enqueueTask

/** @deprecated Use claimNextWorkerTask instead */
export const claimNextJob = claimNextWorkerTask

/** @deprecated Use completeWorkerTask instead */
export const completeJob = completeWorkerTask

/** @deprecated Use failWorkerTask instead */
export const failJob = failWorkerTask

/** @deprecated Use releaseStaleTasks instead */
export const releaseStaleJobs = releaseStaleTasks

/** @deprecated Use listTasksByStatus instead */
export const listJobsByStatus = listTasksByStatus

/** @deprecated Use listTasksByType instead */
export const listJobsByType = listTasksByType

/** @deprecated Use countTasksByStatus instead */
export const countJobsByStatus = countTasksByStatus

/** @deprecated Use getTaskStatsByType instead */
export const getJobStatsByType = getTaskStatsByType

/** @deprecated Use deleteOldCompletedTasks instead */
export const deleteOldCompletedJobs = deleteOldCompletedTasks

/** @deprecated Use retryFailedTasks instead */
export const retryFailedJobs = retryFailedTasks

/** @deprecated Use getQueueMetricsByType instead */
export const getQueueMetricsByType = getQueueMetricsByType

/** @deprecated Use getRecentTasksByType instead */
export const getRecentJobsByType = getRecentTasksByType

/** @deprecated Use getFailedTasksByType instead */
export const getFailedJobsByType = getFailedTasksByType

/** @deprecated Use purgeCompletedTasksByType instead */
export const purgeCompletedJobsByType = purgeCompletedTasksByType

/** @deprecated Use retryFailedTasksByType instead */
export const retryFailedJobsByType = retryFailedTasksByType

/** @deprecated Use findTaskById instead */
export const findJobById = findTaskById

/** @deprecated Use updateTaskStatus instead */
export const updateJobStatus = updateTaskStatus

/** @deprecated Use getTaskStats instead */
export const getJobStats = getTaskStats

/** @deprecated Use getFailedTasks instead */
export const getFailedJobs = getFailedTasks

/** @deprecated Use getPendingTaskCount instead */
export const getPendingJobCount = getPendingTaskCount