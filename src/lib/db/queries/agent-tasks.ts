// Note: All agent queries use admin client since agent tables don't have user-facing RLS policies
import { createSupabaseAdminClient } from '@/lib/db/supabase'
import type {
  AgentTask,
  AgentTaskType,
  FetcherPayload,
  SuggestionPayload,
  ApplyPayload,
} from '@/lib/db/types/agent.types'

/**
 * Create a new task for an agent
 * Uses admin client to bypass RLS since this may be called from agent API context
 */
export async function createAgentTask(
  workspaceId: string,
  taskType: AgentTaskType,
  payload: Record<string, unknown>,
  options?: {
    priority?: number
    scheduled_at?: string
    unique_key?: string
  }
): Promise<AgentTask> {
  const supabase = await createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agent_tasks')
    // @ts-expect-error - payload type Record<string, unknown> is incompatible with Supabase Json column type
    .insert({
      workspace_id: workspaceId,
      task_type: taskType,
      payload,
      priority: options?.priority || 0,
      scheduled_at: options?.scheduled_at || new Date().toISOString(),
      unique_key: options?.unique_key,
    })
    .select()
    .single()

  if (error) {
    // Handle unique constraint violation
    if (error.code === '23505' && options?.unique_key) {
      // Task already exists, fetch and return it
      const existing = await getTaskByUniqueKey(options.unique_key)
      if (existing) return existing
    }
    throw new Error(`Failed to create agent task: ${error.message}`)
  }

  // Cast data - database schema matches but TypeScript infers string for enum columns
  return data as unknown as AgentTask
}

/**
 * Get pending tasks for a workspace
 * Enforces per-type concurrency: only returns one pending task per type,
 * and excludes types that already have an active (CLAIMED/RUNNING) task.
 * Uses admin client to bypass RLS since this may be called from agent API context
 */
export async function getPendingTasks(
  workspaceId: string,
  limit: number = 10
): Promise<AgentTask[]> {
  const supabase = await createSupabaseAdminClient()

  // Step 1: Get task types that already have an active (CLAIMED or RUNNING) task
  const { data: activeTasks } = await supabase
    .from('agent_tasks')
    .select('task_type')
    .eq('workspace_id', workspaceId)
    .in('status', ['CLAIMED', 'RUNNING'])

  const activeTypes = new Set(activeTasks?.map(t => t.task_type) || [])

  // Step 2: Get all pending tasks ordered by priority and scheduled_at
  const { data, error } = await supabase
    .from('agent_tasks')
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('status', 'PENDING')
    .lte('scheduled_at', new Date().toISOString())
    .order('priority', { ascending: false })
    .order('scheduled_at', { ascending: true })

  if (error) {
    throw new Error(`Failed to get pending tasks: ${error.message}`)
  }

  // Step 3: Filter to enforce per-type concurrency
  // - Exclude types that already have an active task
  // - Only return one task per type
  const seenTypes = new Set<string>()
  const eligibleTasks: AgentTask[] = []

  for (const task of data || []) {
    // Skip if this type already has an active task
    if (activeTypes.has(task.task_type)) continue

    // Skip if we already have a pending task of this type in our result
    if (seenTypes.has(task.task_type)) continue

    seenTypes.add(task.task_type)
    eligibleTasks.push(task as unknown as AgentTask)

    // Stop if we've reached the limit
    if (eligibleTasks.length >= limit) break
  }

  return eligibleTasks
}

/**
 * Claim a task atomically
 */
export async function claimTask(
  taskId: string,
  agentKeyId: string
): Promise<AgentTask | null> {
  const supabase = await createSupabaseAdminClient()

  // Atomic claim using UPDATE with WHERE status = 'PENDING'
  const { data, error } = await supabase
    .from('agent_tasks')
    .update({
      status: 'CLAIMED',
      claimed_at: new Date().toISOString(),
      claimed_by: agentKeyId,
      agent_key_id: agentKeyId,
    })
    .eq('id', taskId)
    .eq('status', 'PENDING')
    .select()
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      // No rows updated, task was already claimed
      return null
    }
    throw new Error(`Failed to claim task: ${error.message}`)
  }

  // Cast data - database schema matches but TypeScript infers string for enum columns
  return data as unknown as AgentTask
}

/**
 * Start a claimed task
 */
export async function startTask(
  taskId: string,
  agentKeyId: string
): Promise<void> {
  const supabase = await createSupabaseAdminClient()

  const { error } = await supabase
    .from('agent_tasks')
    .update({
      status: 'RUNNING',
      started_at: new Date().toISOString(),
    })
    .eq('id', taskId)
    .eq('claimed_by', agentKeyId)
    .eq('status', 'CLAIMED')

  if (error) {
    throw new Error(`Failed to start task: ${error.message}`)
  }
}

/**
 * Complete a task successfully
 */
export async function completeTask(
  taskId: string,
  agentKeyId: string,
  result: Record<string, unknown>
): Promise<void> {
  const supabase = await createSupabaseAdminClient()

  const { error } = await supabase
    .from('agent_tasks')
    .update({
      status: 'COMPLETED',
      completed_at: new Date().toISOString(),
      result,
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId)
    .eq('claimed_by', agentKeyId)
    .in('status', ['RUNNING', 'CLAIMED'])

  if (error) {
    throw new Error(`Failed to complete task: ${error.message}`)
  }
}

/**
 * Fail a task
 */
export async function failTask(
  taskId: string,
  agentKeyId: string,
  error: string,
  retryable: boolean = true
): Promise<void> {
  const supabase = await createSupabaseAdminClient()

  // Get current task to check attempts
  const { data: task } = await supabase
    .from('agent_tasks')
    .select('attempts, max_attempts')
    .eq('id', taskId)
    .single()

  if (!task) {
    throw new Error('Task not found')
  }

  const newAttempts = task.attempts + 1
  const shouldRetry = retryable && newAttempts < task.max_attempts

  const { error: updateError } = await supabase
    .from('agent_tasks')
    .update({
      status: shouldRetry ? 'PENDING' : 'FAILED',
      attempts: newAttempts,
      error,
      claimed_at: shouldRetry ? null : task.claimed_at,
      claimed_by: shouldRetry ? null : task.claimed_by,
      agent_key_id: shouldRetry ? null : task.agent_key_id,
      completed_at: shouldRetry ? null : new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId)
    .eq('claimed_by', agentKeyId)

  if (updateError) {
    throw new Error(`Failed to fail task: ${updateError.message}`)
  }
}

/**
 * Get task by unique key
 * Uses admin client to bypass RLS since this may be called from agent API context
 */
export async function getTaskByUniqueKey(uniqueKey: string): Promise<AgentTask | null> {
  const supabase = await createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agent_tasks')
    .select('*')
    .eq('unique_key', uniqueKey)
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      return null
    }
    throw new Error(`Failed to get task by unique key: ${error.message}`)
  }

  return data
}

export type MetricTimeframe = '24h' | '7d' | '30d' | 'all'

/**
 * Get task statistics for a workspace
 * Uses admin client to bypass RLS since agent_tasks may not have user-facing RLS policies
 *
 * @param workspaceId - The workspace to get stats for
 * @param timeframe - Optional timeframe for completed/failed metrics (pending/running are always current)
 */
export async function getTaskStatistics(
  workspaceId: string,
  timeframe?: MetricTimeframe
): Promise<{
  pending: number
  running: number
  completed: number
  failed: number
  total: number
}> {
  const supabase = await createSupabaseAdminClient()

  // Calculate cutoff date for timeframe-based metrics
  const getCutoffDate = (): string | null => {
    if (!timeframe || timeframe === 'all') return null
    const now = new Date()
    switch (timeframe) {
      case '24h':
        return new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()
      case '7d':
        return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
      case '30d':
        return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()
      default:
        return null
    }
  }

  const cutoff = getCutoffDate()

  // Get current state metrics (pending, running) - no timeframe filter
  const { data: currentTasks } = await supabase
    .from('agent_tasks')
    .select('status')
    .eq('workspace_id', workspaceId)
    .in('status', ['PENDING', 'CLAIMED', 'RUNNING'])

  // Get historical metrics (completed, failed) - with optional timeframe filter
  let historicalQuery = supabase
    .from('agent_tasks')
    .select('status')
    .eq('workspace_id', workspaceId)
    .in('status', ['COMPLETED', 'FAILED'])

  if (cutoff) {
    historicalQuery = historicalQuery.gte('completed_at', cutoff)
  }

  const { data: historicalTasks } = await historicalQuery

  const stats = {
    pending: 0,
    running: 0,
    completed: 0,
    failed: 0,
    total: 0,
  }

  // Count current state tasks
  if (currentTasks) {
    currentTasks.forEach(task => {
      stats.total++
      switch (task.status) {
        case 'PENDING':
          stats.pending++
          break
        case 'CLAIMED':
        case 'RUNNING':
          stats.running++
          break
      }
    })
  }

  // Count historical tasks
  if (historicalTasks) {
    historicalTasks.forEach(task => {
      stats.total++
      switch (task.status) {
        case 'COMPLETED':
          stats.completed++
          break
        case 'FAILED':
          stats.failed++
          break
      }
    })
  }

  return stats
}

/**
 * Release stale tasks (claimed but not completed within timeout)
 */
export async function releaseStaleTask(timeoutMs: number = 5 * 60 * 1000): Promise<number> {
  const supabase = await createSupabaseAdminClient()

  const cutoffTime = new Date(Date.now() - timeoutMs).toISOString()

  const { data, error } = await supabase
    .from('agent_tasks')
    .update({
      status: 'PENDING',
      claimed_at: null,
      claimed_by: null,
      agent_key_id: null,
      attempts: supabase.rpc('increment_attempts'),
    })
    .in('status', ['CLAIMED', 'RUNNING'])
    .lt('claimed_at', cutoffTime)
    .select('id')

  if (error) {
    console.error(`Failed to release stale tasks: ${error.message}`)
    return 0
  }

  return data?.length || 0
}

/**
 * Get recent tasks for a workspace
 * Uses admin client to bypass RLS since agent_tasks may not have user-facing RLS policies
 */
export async function getRecentTasks(
  workspaceId: string,
  limit: number = 20
): Promise<AgentTask[]> {
  const supabase = await createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agent_tasks')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to get recent tasks: ${error.message}`)
  }

  return data || []
}

/**
 * Retry failed tasks
 * Uses admin client to bypass RLS since agent_tasks may not have user-facing RLS policies
 */
export async function retryFailedTasks(
  workspaceId: string,
  taskType?: AgentTaskType
): Promise<number> {
  const supabase = await createSupabaseAdminClient()

  let query = supabase
    .from('agent_tasks')
    .update({
      status: 'PENDING',
      attempts: 0,
      error: null,
      claimed_at: null,
      claimed_by: null,
      agent_key_id: null,
      started_at: null,
      completed_at: null,
      result: null,
    })
    .eq('workspace_id', workspaceId)
    .eq('status', 'FAILED')

  if (taskType) {
    query = query.eq('task_type', taskType)
  }

  const { data, error } = await query.select('id')

  if (error) {
    throw new Error(`Failed to retry failed tasks: ${error.message}`)
  }

  return data?.length || 0
}

/**
 * Cancel pending tasks
 * Uses admin client to bypass RLS since agent_tasks may not have user-facing RLS policies
 */
export async function cancelPendingTasks(
  workspaceId: string,
  taskType?: AgentTaskType
): Promise<number> {
  const supabase = await createSupabaseAdminClient()

  let query = supabase
    .from('agent_tasks')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('status', 'PENDING')

  if (taskType) {
    query = query.eq('task_type', taskType)
  }

  const { data, error } = await query.select('id')

  if (error) {
    throw new Error(`Failed to cancel pending tasks: ${error.message}`)
  }

  return data?.length || 0
}

// Helper functions to create specific task types

export async function createFetcherTask(
  workspaceId: string,
  payload: FetcherPayload
): Promise<AgentTask> {
  return createAgentTask(workspaceId, 'fetcher', payload, {
    priority: 1,
    unique_key: `fetcher_${workspaceId}_${Date.now()}`,
  })
}

export async function createSuggestionTask(
  workspaceId: string,
  payload: SuggestionPayload
): Promise<AgentTask> {
  return createAgentTask(workspaceId, 'suggestion', payload, {
    priority: 0,
    unique_key: `suggestion_${payload.candidate_id}`,
  })
}

export async function createApplyTask(
  workspaceId: string,
  payload: ApplyPayload
): Promise<AgentTask> {
  return createAgentTask(workspaceId, 'apply', payload, {
    priority: 0,
    unique_key: `apply_${payload.candidate_id}`,
  })
}

/**
 * Get recent tasks by type (for UI display)
 */
export async function getRecentTasksByType(
  taskType: AgentTaskType,
  limit: number = 20
): Promise<AgentTask[]> {
  const supabase = await createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agent_tasks')
    .select('*')
    .eq('task_type', taskType)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to get recent tasks by type: ${error.message}`)
  }

  return data || []
}

/**
 * Get failed tasks by type (for UI display)
 */
export async function getFailedTasksByType(
  taskType: AgentTaskType,
  limit: number = 10
): Promise<AgentTask[]> {
  const supabase = await createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agent_tasks')
    .select('*')
    .eq('task_type', taskType)
    .eq('status', 'FAILED')
    .order('completed_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to get failed tasks by type: ${error.message}`)
  }

  return data || []
}

/** Status counts for a task type */
type TaskStatusCounts = {
  PENDING: number
  CLAIMED: number
  RUNNING: number
  COMPLETED: number
  FAILED: number
}

/**
 * Get task queue metrics by type (for UI display)
 */
export async function getTaskQueueMetricsByType(): Promise<Record<AgentTaskType, TaskStatusCounts>> {
  const supabase = await createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agent_tasks')
    .select('task_type, status')

  if (error) {
    throw new Error(`Failed to get task queue metrics: ${error.message}`)
  }

  const taskTypes: AgentTaskType[] = ['fetcher', 'suggestion', 'apply', 'logger', 'maintain']
  const defaultCounts: TaskStatusCounts = {
    PENDING: 0,
    CLAIMED: 0,
    RUNNING: 0,
    COMPLETED: 0,
    FAILED: 0,
  }

  // Initialize all task types with zero counts
  const metrics = Object.fromEntries(
    taskTypes.map(type => [type, { ...defaultCounts }])
  ) as Record<AgentTaskType, TaskStatusCounts>

  // Count tasks by type and status
  for (const task of data || []) {
    const typeKey = task.task_type as AgentTaskType
    const statusKey = task.status as keyof TaskStatusCounts
    if (metrics[typeKey] && statusKey in metrics[typeKey]) {
      metrics[typeKey][statusKey]++
    }
  }

  return metrics
}