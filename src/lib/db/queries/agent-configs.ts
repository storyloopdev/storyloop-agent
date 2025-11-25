// @ts-nocheck
// TypeScript checking disabled: Agent tables (agent_configs, agent_tasks, etc.) are not in
// Supabase-generated database.types.ts. Types are defined in @/lib/db/types/agent.types.ts
// and enforced at runtime. To fix: run `npx supabase gen types typescript` after adding tables.
import { createServerSupabaseClient, createSupabaseAdminClient } from '@/lib/db/supabase'
import type {
  AgentConfig,
  AgentTaskType,
  GetAgentConfigResponse,
  WorkerSettings,
} from '@/lib/db/types/agent.types'

// Default worker settings when none exist
// schedule_interval_ms = how often the worker creates tasks
const DEFAULT_WORKER_SETTINGS: WorkerSettings = {
  fetcher: { enabled: true, schedule_interval_ms: 28800000 },       // 8 hours
  suggestion: { enabled: true },
  apply: { enabled: true },
  logger: { enabled: false, log_level: 'info', schedule_interval_ms: 30000 },  // 30 seconds
  maintain: { enabled: false, retention_days: 7, schedule_interval_ms: 21600000 },  // 6 hours
}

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
 * Returns the new worker-based structure
 */
export async function getAgentConfigForApi(
  workspaceId: string
): Promise<GetAgentConfigResponse | null> {
  const config = await getAgentConfig(workspaceId)

  if (!config) {
    // Return default config if none exists
    return {
      heartbeat_interval_ms: 60000,
      task_poll_interval_ms: 300000,  // 5 minutes default
      max_concurrent_tasks: 1,
      workers: DEFAULT_WORKER_SETTINGS,
      limits: {
        max_ado_syncs_per_hour: 12,
        max_clarity_requests_per_hour: 60,
        max_openai_tokens_per_hour: 100000,
      },
      version: 'v1',
    }
  }

  // Merge stored worker_settings with defaults for any missing fields
  const workers = mergeWorkerSettings(config.worker_settings)

  return {
    heartbeat_interval_ms: config.heartbeat_interval_ms,
    task_poll_interval_ms: config.task_poll_interval_ms ?? 300000,
    max_concurrent_tasks: config.max_concurrent_tasks,
    workers,
    limits: {
      max_ado_syncs_per_hour: config.max_ado_syncs_per_hour,
      max_clarity_requests_per_hour: config.max_clarity_requests_per_hour,
      max_openai_tokens_per_hour: config.max_openai_tokens_per_hour,
    },
    version: config.config_version,
  }
}

/**
 * Merge stored worker settings with defaults
 * Ensures all worker types have complete settings even if partially stored
 */
function mergeWorkerSettings(stored: WorkerSettings | null): WorkerSettings {
  if (!stored) {
    return DEFAULT_WORKER_SETTINGS
  }

  return {
    fetcher: {
      ...DEFAULT_WORKER_SETTINGS.fetcher,
      ...stored.fetcher,
    },
    suggestion: {
      ...DEFAULT_WORKER_SETTINGS.suggestion,
      ...stored.suggestion,
    },
    apply: {
      ...DEFAULT_WORKER_SETTINGS.apply,
      ...stored.apply,
    },
    logger: {
      ...DEFAULT_WORKER_SETTINGS.logger,
      ...stored.logger,
    },
    maintain: {
      ...DEFAULT_WORKER_SETTINGS.maintain,
      ...stored.maintain,
    },
  }
}

/**
 * Update worker settings
 */
export async function updateWorkerSettings(
  workspaceId: string,
  workerSettings: Partial<WorkerSettings>,
  userId: string
): Promise<void> {
  const config = await getAgentConfig(workspaceId)
  const currentSettings = config?.worker_settings || DEFAULT_WORKER_SETTINGS

  // Merge new settings with current
  const mergedSettings: WorkerSettings = {
    ...currentSettings,
    ...workerSettings,
    fetcher: workerSettings.fetcher
      ? { ...currentSettings.fetcher, ...workerSettings.fetcher }
      : currentSettings.fetcher,
    suggestion: workerSettings.suggestion
      ? { ...currentSettings.suggestion, ...workerSettings.suggestion }
      : currentSettings.suggestion,
    apply: workerSettings.apply
      ? { ...currentSettings.apply, ...workerSettings.apply }
      : currentSettings.apply,
    logger: workerSettings.logger
      ? { ...currentSettings.logger, ...workerSettings.logger }
      : currentSettings.logger,
    maintain: workerSettings.maintain
      ? { ...currentSettings.maintain, ...workerSettings.maintain }
      : currentSettings.maintain,
  }

  await upsertAgentConfig(
    workspaceId,
    { worker_settings: mergedSettings } as any,
    userId
  )
}

/**
 * Update enabled task types (legacy - use updateWorkerSettings instead)
 * @deprecated Use updateWorkerSettings to enable/disable workers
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