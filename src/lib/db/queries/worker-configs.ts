// Note: worker_configs table is not in generated types; agent_configs IS in types
import { createServerSupabaseClient } from '@/lib/db/supabase'
import type { AgentTaskType } from '@/lib/db/types/agent.types'

export interface WorkerConfig {
  id: string
  workspace_id: string
  worker_type: AgentTaskType
  enabled: boolean
  max_concurrent_tasks: number
  max_tasks_per_hour: number | null
  fetcher_batch_size: number | null
  suggestion_model: string | null
  suggestion_max_tokens: number | null
  logger_batch_size: number | null
  created_at: string
  updated_at: string
  updated_by: string | null
}

export interface GlobalConfig {
  poll_interval_ms: number
  heartbeat_interval_ms: number
}

/**
 * Get worker configuration for a specific worker type
 */
export async function getWorkerConfig(
  workspaceId: string,
  workerType: AgentTaskType
): Promise<WorkerConfig | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- table not in generated types
    .from('worker_configs' as any)
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('worker_type', workerType)
    .returns<WorkerConfig>()
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to get worker config: ${error.message}`)
  }

  return data
}

/**
 * Get all worker configurations for a workspace
 */
export async function getAllWorkerConfigs(
  workspaceId: string
): Promise<WorkerConfig[]> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- table not in generated types
    .from('worker_configs' as any)
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('worker_type', { ascending: true })
    .returns<WorkerConfig[]>()

  if (error) {
    throw new Error(`Failed to get worker configs: ${error.message}`)
  }

  return data || []
}

/**
 * Update worker configuration
 */
export async function updateWorkerConfig(
  workspaceId: string,
  workerType: AgentTaskType,
  updates: Partial<Omit<WorkerConfig, 'id' | 'workspace_id' | 'worker_type' | 'created_at' | 'updated_at'>>,
  userId: string
): Promise<WorkerConfig> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- table not in generated types
    .from('worker_configs' as any)
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
      updated_by: userId,
    })
    .eq('workspace_id', workspaceId)
    .eq('worker_type', workerType)
    .select()
    .returns<WorkerConfig[]>()
    .single()

  if (error) {
    throw new Error(`Failed to update worker config: ${error.message}`)
  }

  return data as WorkerConfig
}

/**
 * Create or update worker configuration (upsert)
 */
export async function upsertWorkerConfig(
  workspaceId: string,
  workerType: AgentTaskType,
  config: Partial<Omit<WorkerConfig, 'id' | 'workspace_id' | 'worker_type' | 'created_at' | 'updated_at'>>,
  userId: string
): Promise<WorkerConfig> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- table not in generated types
    .from('worker_configs' as any)
    .upsert(
      {
        workspace_id: workspaceId,
        worker_type: workerType,
        ...config,
        updated_at: new Date().toISOString(),
        updated_by: userId,
      },
      {
        onConflict: 'workspace_id,worker_type',
        ignoreDuplicates: false,
      }
    )
    .select()
    .returns<WorkerConfig[]>()
    .single()

  if (error) {
    throw new Error(`Failed to upsert worker config: ${error.message}`)
  }

  return data as WorkerConfig
}

/**
 * Get enabled worker types for a workspace
 */
export async function getEnabledWorkerTypes(
  workspaceId: string
): Promise<AgentTaskType[]> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- table not in generated types
    .from('worker_configs' as any)
    .select('worker_type')
    .eq('workspace_id', workspaceId)
    .eq('enabled', true)
    .returns<{ worker_type: AgentTaskType }[]>()

  if (error) {
    throw new Error(`Failed to get enabled worker types: ${error.message}`)
  }

  return (data || []).map(row => row.worker_type)
}

/**
 * Toggle worker enabled state
 */
export async function toggleWorkerEnabled(
  workspaceId: string,
  workerType: AgentTaskType,
  enabled: boolean,
  userId: string
): Promise<WorkerConfig> {
  return updateWorkerConfig(workspaceId, workerType, { enabled }, userId)
}

/**
 * Get global configuration (from agent_configs)
 */
export async function getGlobalConfig(
  workspaceId: string
): Promise<GlobalConfig> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('agent_configs')
    .select('poll_interval_ms, heartbeat_interval_ms')
    .eq('workspace_id', workspaceId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      // Return defaults if no config exists
      return {
        poll_interval_ms: 300000,  // 5 minutes
        heartbeat_interval_ms: 60000,    // 60 seconds
      }
    }
    throw new Error(`Failed to get global config: ${error.message}`)
  }

  return {
    poll_interval_ms: data.poll_interval_ms ?? 300000,
    heartbeat_interval_ms: data.heartbeat_interval_ms ?? 60000,
  }
}

/**
 * Update global configuration (in agent_configs)
 */
export async function updateGlobalConfig(
  workspaceId: string,
  updates: Partial<GlobalConfig>,
  userId: string
): Promise<void> {
  const supabase = await createServerSupabaseClient()

  const { error } = await supabase
    .from('agent_configs')
    .upsert(
      {
        workspace_id: workspaceId,
        ...updates,
        updated_at: new Date().toISOString(),
        updated_by: userId,
      },
      {
        onConflict: 'workspace_id',
        ignoreDuplicates: false,
      }
    )

  if (error) {
    throw new Error(`Failed to update global config: ${error.message}`)
  }
}
