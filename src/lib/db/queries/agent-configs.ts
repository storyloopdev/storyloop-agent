// Note: All agent queries use admin client since agent tables don't have user-facing RLS policies
// Custom AgentConfig type is used instead of generated types because it includes
// additional computed fields and stricter typing for worker_settings.
import { createSupabaseAdminClient } from '@/lib/db/supabase'
import type {
  AgentConfig,
  AgentTaskType,
  GetAgentConfigResponse,
  WorkerSettings,
  FilterWorkerSettings,
  DisabledBy,
} from '@/lib/db/types/agent.types'
import { DEFAULT_ACTIVE_SUGGESTION_RULE_IDS } from '@shared/suggestion/rules'
import { WORKER_DEPENDENCIES, type WorkerType, type ServiceType } from '@shared/resilience'
import { getAdoConfiguration, getSuggestionConfiguration } from './settings'
import {
  SCHEDULE_5_MINUTES_MS,
  SCHEDULE_30_SECONDS_MS,
  SCHEDULE_6_HOURS_MS,
  SCHEDULE_8_HOURS_MS,
} from '@/lib/constants'

// Default max items per sync (matches agent DEFAULT_MAX_ITEMS)
const DEFAULT_MAX_ITEMS = 500

// Default worker settings when none exist
// schedule_interval_ms = how often the worker creates tasks
const DEFAULT_WORKER_SETTINGS: WorkerSettings = {
  fetcher: { enabled: true, schedule_interval_ms: SCHEDULE_8_HOURS_MS, max_items: DEFAULT_MAX_ITEMS },
  suggestion: { enabled: true, active_rules: DEFAULT_ACTIVE_SUGGESTION_RULE_IDS },
  apply: { enabled: true },
  logger: { enabled: false, log_level: 'info', schedule_interval_ms: SCHEDULE_30_SECONDS_MS },
  maintain: { enabled: false, retention_days: 7, schedule_interval_ms: SCHEDULE_6_HOURS_MS },
  filter: { enabled: true, exclusion_rules: [] },
}

/**
 * Get agent configuration for a workspace
 */
export async function getAgentConfig(workspaceId: string): Promise<AgentConfig | null> {
  const supabase = await createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agent_configs')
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

  // Cast to custom AgentConfig type (has stricter typing than generated Json type)
  return data as unknown as AgentConfig
}

/**
 * Create or update agent configuration
 */
export async function upsertAgentConfig(
  workspaceId: string,
  config: Partial<AgentConfig>,
  userId: string
): Promise<AgentConfig> {
  const supabase = await createSupabaseAdminClient()

  // Increment version on update
  const newVersion = `v${Date.now()}`

  const { data, error } = await supabase
    .from('agent_configs')
    // @ts-expect-error - WorkerSettings type is incompatible with Supabase Json column type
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

  // Cast to custom AgentConfig type (has stricter typing than generated Json type)
  return data as unknown as AgentConfig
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
      task_poll_interval_ms: SCHEDULE_5_MINUTES_MS,
      max_concurrent_tasks: 1,
      workers: DEFAULT_WORKER_SETTINGS,
      limits: {
        max_fetcher_requests_per_hour: 12,
        max_suggestion_requests_per_hour: 60,
        max_openai_tokens_per_hour: 100000,
      },
      version: 'v1',
    }
  }

  // Merge stored worker_settings with defaults for any missing fields
  const workers = mergeWorkerSettings(config.worker_settings)

  return {
    heartbeat_interval_ms: config.heartbeat_interval_ms,
    task_poll_interval_ms: config.task_poll_interval_ms ?? SCHEDULE_5_MINUTES_MS,
    max_concurrent_tasks: config.max_concurrent_tasks,
    workers,
    limits: {
      max_fetcher_requests_per_hour: config.max_fetcher_requests_per_hour,
      max_suggestion_requests_per_hour: config.max_suggestion_requests_per_hour,
      max_openai_tokens_per_hour: config.max_openai_tokens_per_hour,
    },
    version: config.config_version,
  }
}

/**
 * Merge stored worker settings with defaults
 * Ensures all worker types have complete settings even if partially stored
 * worker_settings.fetcher.max_items is the source of truth for item limits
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
    filter: {
      ...DEFAULT_WORKER_SETTINGS.filter,
      ...stored.filter,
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
    filter: workerSettings.filter
      ? { ...currentSettings.filter, ...workerSettings.filter }
      : currentSettings.filter,
  }

  await upsertAgentConfig(
    workspaceId,
    { worker_settings: mergedSettings } as Partial<AgentConfig>,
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
    max_suggestion_requests_per_hour?: number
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
    .from('agent_configs')
    .select('*')
    .order('updated_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to get all agent configs: ${error.message}`)
  }

  // Cast to custom AgentConfig type (has stricter typing than generated Json type)
  return (data ?? []) as unknown as AgentConfig[]
}

/**
 * Disable a worker with a reason (used by service health on permanent errors)
 *
 * @param workspaceId - Workspace ID
 * @param workerType - Type of worker to disable
 * @param reason - User-friendly reason for disabling
 * @param disabledBy - Who is disabling (admin or system)
 */
export async function disableWorkerWithReason(
  workspaceId: string,
  workerType: WorkerType,
  reason: string,
  disabledBy: DisabledBy = 'system'
): Promise<void> {
  const config = await getAgentConfig(workspaceId)
  const currentSettings = config?.worker_settings || DEFAULT_WORKER_SETTINGS

  const updatedSettings: WorkerSettings = {
    ...currentSettings,
    [workerType]: {
      ...currentSettings[workerType],
      enabled: false,
      disabled_reason: reason,
      disabled_at: new Date().toISOString(),
      disabled_by: disabledBy,
    },
  }

  // Use admin client as this may be called from system context
  const supabase = await createSupabaseAdminClient()
  const newVersion = `v${Date.now()}`

  const { error } = await supabase
    .from('agent_configs')
    // @ts-expect-error - WorkerSettings type is incompatible with Supabase Json column type
    .upsert(
      {
        workspace_id: workspaceId,
        worker_settings: updatedSettings,
        config_version: newVersion,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: 'workspace_id',
        ignoreDuplicates: false,
      }
    )

  if (error) {
    throw new Error(`Failed to disable worker: ${error.message}`)
  }
}

/**
 * Re-enable a worker (clears disabled reason)
 *
 * Validates that required services are configured before enabling.
 *
 * @param workspaceId - Workspace ID
 * @param workerType - Type of worker to enable
 * @param userId - User performing the action
 * @returns Success status and error if validation fails
 */
export async function enableWorker(
  workspaceId: string,
  workerType: WorkerType,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  // Check service dependencies
  const dependencies = WORKER_DEPENDENCIES[workerType]

  for (const service of dependencies) {
    const configured = await isServiceConfigured(workspaceId, service)
    if (!configured) {
      const serviceName = service === 'azure_devops' ? 'Azure DevOps' : 'Azure OpenAI'
      return {
        success: false,
        error: `${serviceName} must be configured before enabling this worker.`,
      }
    }
  }

  // Enable worker and clear disabled reason
  const config = await getAgentConfig(workspaceId)
  const currentSettings = config?.worker_settings || DEFAULT_WORKER_SETTINGS

  const updatedSettings: WorkerSettings = {
    ...currentSettings,
    [workerType]: {
      ...currentSettings[workerType],
      enabled: true,
      disabled_reason: undefined,
      disabled_at: undefined,
      disabled_by: undefined,
    },
  }

  await upsertAgentConfig(
    workspaceId,
    { worker_settings: updatedSettings } as Partial<AgentConfig>,
    userId
  )

  return { success: true }
}

/**
 * Check if a service is configured for a workspace
 */
async function isServiceConfigured(
  workspaceId: string,
  service: ServiceType
): Promise<boolean> {
  if (service === 'azure_devops') {
    const config = await getAdoConfiguration(workspaceId)
    return !!(config?.organization && config?.project && config?.patToken)
  }

  if (service === 'azure_openai') {
    const config = await getSuggestionConfiguration(workspaceId)
    return !!(config?.endpoint && config?.deployment && config?.apiKey)
  }

  return false
}

/**
 * Check if a worker can be enabled based on service dependencies
 */
export async function canEnableWorker(
  workspaceId: string,
  workerType: WorkerType
): Promise<{ canEnable: boolean; reason?: string; missingServices?: ServiceType[] }> {
  const dependencies = WORKER_DEPENDENCIES[workerType]

  // Workers with no dependencies can always be enabled
  if (dependencies.length === 0) {
    return { canEnable: true }
  }

  const missingServices: ServiceType[] = []

  for (const service of dependencies) {
    const configured = await isServiceConfigured(workspaceId, service)
    if (!configured) {
      missingServices.push(service)
    }
  }

  if (missingServices.length > 0) {
    const serviceNames = missingServices
      .map(s => (s === 'azure_devops' ? 'Azure DevOps' : 'Azure OpenAI'))
      .join(', ')
    return {
      canEnable: false,
      reason: `${serviceNames} must be configured first.`,
      missingServices,
    }
  }

  return { canEnable: true }
}

/**
 * Update filter worker settings (exclusion rules)
 *
 * @param workspaceId - Workspace ID
 * @param filterSettings - Partial filter settings to update
 * @param userId - User performing the action
 */
export async function updateFilterWorkerSettings(
  workspaceId: string,
  filterSettings: Partial<FilterWorkerSettings>,
  userId: string
): Promise<void> {
  await updateWorkerSettings(workspaceId, { filter: filterSettings as FilterWorkerSettings }, userId)
}

/**
 * Get filter worker settings for a workspace
 *
 * @param workspaceId - Workspace ID
 * @returns Filter worker settings with exclusion rules
 */
export async function getFilterWorkerSettings(workspaceId: string): Promise<FilterWorkerSettings> {
  const config = await getAgentConfig(workspaceId)
  const workerSettings = mergeWorkerSettings(config?.worker_settings ?? null)
  return workerSettings.filter
}