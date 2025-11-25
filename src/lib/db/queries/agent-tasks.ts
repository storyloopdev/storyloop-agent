// @ts-nocheck
// TypeScript checking disabled: Agent tables (agent_configs, agent_tasks, etc.) are not in
// Supabase-generated database.types.ts. Types are defined in @/lib/db/types/agent.types.ts
// and enforced at runtime. To fix: run `npx supabase gen types typescript` after adding tables.
import { createServerSupabaseClient, createSupabaseAdminClient } from '@/lib/db/supabase'
import type {
  AgentTask,
  AgentTaskType,
  AgentTaskStatus,
  AdoSyncPayload,
  ClaritySuggestionPayload,
  ConsensusEvaluationPayload,
} from '@/lib/db/types/agent.types'

/**
 * Create a new task for an agent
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
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('agent_tasks' as any)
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

  return data
}

/**
 * Get pending tasks for a workspace
 */
export async function getPendingTasks(
  workspaceId: string,
  limit: number = 10
): Promise<AgentTask[]> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('agent_tasks' as any)
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('status', 'PENDING')
    .lte('scheduled_at', new Date().toISOString())
    .order('priority', { ascending: false })
    .order('scheduled_at', { ascending: true })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to get pending tasks: ${error.message}`)
  }

  return data || []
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
    .from('agent_tasks' as any)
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

  return data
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
    .from('agent_tasks' as any)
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
    .from('agent_tasks' as any)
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
    .from('agent_tasks' as any)
    .select('attempts, max_attempts')
    .eq('id', taskId)
    .single()

  if (!task) {
    throw new Error('Task not found')
  }

  const newAttempts = task.attempts + 1
  const shouldRetry = retryable && newAttempts < task.max_attempts

  const { error: updateError } = await supabase
    .from('agent_tasks' as any)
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
 */
export async function getTaskByUniqueKey(uniqueKey: string): Promise<AgentTask | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('agent_tasks' as any)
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

/**
 * Get task statistics for a workspace
 */
export async function getTaskStatistics(workspaceId: string): Promise<{
  pending: number
  running: number
  completed: number
  failed: number
  total: number
}> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase.rpc('get_task_statistics', {
    p_workspace_id: workspaceId,
  })

  if (error) {
    // Fallback to manual calculation
    const { data: tasks } = await supabase
      .from('agent_tasks' as any)
      .select('status')
      .eq('workspace_id', workspaceId)

    const stats = {
      pending: 0,
      running: 0,
      completed: 0,
      failed: 0,
      total: 0,
    }

    if (tasks) {
      tasks.forEach(task => {
        stats.total++
        switch (task.status) {
          case 'PENDING':
            stats.pending++
            break
          case 'CLAIMED':
          case 'RUNNING':
            stats.running++
            break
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

  return data
}

/**
 * Release stale tasks (claimed but not completed within timeout)
 */
export async function releaseStaleTask(timeoutMs: number = 5 * 60 * 1000): Promise<number> {
  const supabase = await createSupabaseAdminClient()

  const cutoffTime = new Date(Date.now() - timeoutMs).toISOString()

  const { data, error } = await supabase
    .from('agent_tasks' as any)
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
 */
export async function getRecentTasks(
  workspaceId: string,
  limit: number = 20
): Promise<AgentTask[]> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('agent_tasks' as any)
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
 */
export async function retryFailedTasks(
  workspaceId: string,
  taskType?: AgentTaskType
): Promise<number> {
  const supabase = await createServerSupabaseClient()

  let query = supabase
    .from('agent_tasks' as any)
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
 */
export async function cancelPendingTasks(
  workspaceId: string,
  taskType?: AgentTaskType
): Promise<number> {
  const supabase = await createServerSupabaseClient()

  let query = supabase
    .from('agent_tasks' as any)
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

export async function createAdoSyncTask(
  workspaceId: string,
  payload: AdoSyncPayload
): Promise<AgentTask> {
  return createAgentTask(workspaceId, 'ado_sync', payload, {
    priority: 1,
    unique_key: `ado_sync_${workspaceId}_${Date.now()}`,
  })
}

export async function createClaritySuggestionTask(
  workspaceId: string,
  payload: ClaritySuggestionPayload
): Promise<AgentTask> {
  return createAgentTask(workspaceId, 'clarity_suggestion', payload, {
    priority: 0,
    unique_key: `clarity_${payload.candidate_id}`,
  })
}

export async function createConsensusEvaluationTask(
  workspaceId: string,
  payload: ConsensusEvaluationPayload
): Promise<AgentTask> {
  return createAgentTask(workspaceId, 'consensus_evaluation', payload, {
    priority: 0,
    unique_key: `consensus_${payload.candidate_id}`,
  })
}