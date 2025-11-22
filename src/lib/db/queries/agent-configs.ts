// @ts-nocheck - Agent tables not yet in database.types.ts
import { createServerSupabaseClient, createSupabaseAdminClient } from '@/lib/db/supabase'
import type {
  AgentConfig,
  AgentTaskType,
  GetAgentConfigResponse,
} from '@/lib/db/types/agent.types'

/**
 * Get agent configuration for a workspace
 */
export async function getAgentConfig(workspaceId: string): Promise<AgentConfig | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('agent_configs' as any)
    .select('*')
    .eq('workspace_id', workspaceId)
    .single()

  if (error) {
    // No config is not an error
    if (error.code === 'PGRST116') {
      return null
    }
    throw new Error(`Failed to get agent config: ${error.message}`)
  }

  return data
}

/**
 * Create or update agent configuration
 */
export async function upsertAgentConfig(
  workspaceId: string,
  config: Partial<AgentConfig>,
  userId: string
): Promise<AgentConfig> {
  const supabase = await createServerSupabaseClient()

  // Increment version on update
  const newVersion = `v${Date.now()}`

  const { data, error } = await supabase
    .from('agent_configs' as any)
    .upsert(
      {
        workspace_id: workspaceId,
        ...config,
        config_version: newVersion,
        updated_at: new Date().toISOString(),
        updated_by: userId,
      },
      {
        onConflict: 'workspace_id', // Specify which column to use for conflict resolution
        ignoreDuplicates: false, // Update on conflict instead of ignoring
      }
    )
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to upsert agent config: ${error.message}`)
  }

  return data
}

/**
 * Get agent configuration response for API
 */
export async function getAgentConfigForApi(
  workspaceId: string
): Promise<GetAgentConfigResponse | null> {
  const config = await getAgentConfig(workspaceId)

  if (!config) {
    // Return default config if none exists
    return {
      poll_interval_ms: 30000,
      heartbeat_interval_ms: 60000,
      enabled_task_types: ['fetcher', 'suggestion', 'apply', 'logger'],
      max_concurrent_tasks: 1,
      limits: {
        max_fetcher_tasks_per_hour: 12,
        max_clarity_requests_per_hour: 60,
        max_openai_tokens_per_hour: 100000,
      },
      log_level: 'info',
      log_retention_days: 7,
      log_cleanup_interval_ms: 3600000,
      version: 'v1',
    }
  }

  return {
    poll_interval_ms: config.poll_interval_ms,
    heartbeat_interval_ms: config.heartbeat_interval_ms,
    enabled_task_types: config.enabled_task_types as AgentTaskType[],
    max_concurrent_tasks: config.max_concurrent_tasks,
    limits: {
      max_fetcher_tasks_per_hour: config.max_fetcher_tasks_per_hour,
      max_clarity_requests_per_hour: config.max_clarity_requests_per_hour,
      max_openai_tokens_per_hour: config.max_openai_tokens_per_hour,
    },
    log_level: config.log_level || 'info',
    log_retention_days: config.log_retention_days || 7,
    log_cleanup_interval_ms: config.log_cleanup_interval_ms || 3600000,
    version: config.config_version,
  }
}

/**
 * Update enabled task types
 */
export async function updateEnabledTaskTypes(
  workspaceId: string,
  taskTypes: AgentTaskType[],
  userId: string
): Promise<void> {
  await upsertAgentConfig(
    workspaceId,
    { enabled_task_types: taskTypes },
    userId
  )
}

/**
 * Update polling intervals
 */
export async function updatePollingIntervals(
  workspaceId: string,
  pollIntervalMs: number,
  heartbeatIntervalMs: number,
  userId: string
): Promise<void> {
  await upsertAgentConfig(
    workspaceId,
    {
      poll_interval_ms: pollIntervalMs,
      heartbeat_interval_ms: heartbeatIntervalMs,
    },
    userId
  )
}

/**
 * Update rate limits
 */
export async function updateRateLimits(
  workspaceId: string,
  limits: {
    max_fetcher_tasks_per_hour?: number
    max_clarity_requests_per_hour?: number
    max_openai_tokens_per_hour?: number
  },
  userId: string
): Promise<void> {
  await upsertAgentConfig(workspaceId, limits, userId)
}

/**
 * Check if a task type is enabled for a workspace
 */
export async function isTaskTypeEnabled(
  workspaceId: string,
  taskType: AgentTaskType
): Promise<boolean> {
  const config = await getAgentConfig(workspaceId)

  if (!config) {
    // Default: all task types enabled
    return true
  }

  return config.enabled_task_types.includes(taskType)
}

/**
 * Get all workspace configs (admin use)
 */
export async function getAllAgentConfigs(): Promise<AgentConfig[]> {
  const supabase = await createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agent_configs' as any)
    .select('*')
    .order('updated_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to get all agent configs: ${error.message}`)
  }

  return data || []
}