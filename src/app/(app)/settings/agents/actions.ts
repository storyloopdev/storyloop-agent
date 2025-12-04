'use server'

import { z } from 'zod'
import { adminAction } from '@/lib/actions'
import { agentManagementService } from '@/lib/services/agent-management.service'
import { updateWorkerSettings, updateFilterWorkerSettings, getAgentConfig } from '@/lib/db/queries/agent-configs'
import { revalidatePath } from 'next/cache'
import type { WorkerSettings } from '@/lib/db/types/agent.types'
import { DEFAULT_ACTIVE_SUGGESTION_RULE_IDS } from '@shared/suggestion/rules'
import { validateExclusions, type ExclusionConfig } from '@shared/exclusions'

// Schema definitions
const RegisterAgentSchema = z.object({
  name: z.string().optional(),
  expiresInDays: z.number().optional(),
})

const ToggleAgentSchema = z.object({
  workspaceId: z.string(),
  enabled: z.boolean(),
})

const TriggerTaskSchema = z.object({
  workspaceId: z.string(),
  taskType: z.enum(['fetcher', 'suggestion', 'apply', 'logger', 'maintain']),
})

const RetryFailedTasksSchema = z.object({
  workspaceId: z.string(),
  taskType: z.enum(['fetcher', 'suggestion', 'apply', 'logger', 'maintain']).optional(),
})

const UpdateConfigSchema = z.object({
  workspaceId: z.string(),
  enabledTaskTypes: z.array(z.string()).optional(),
  taskPollIntervalMs: z.number().optional(),  // How often to poll for tasks (5m/15m/60m)
  heartbeatIntervalMs: z.number().optional(),
  maxConcurrentTasks: z.number().min(1).max(10).optional(),
  logLevel: z.enum(['debug', 'info', 'warn', 'error']).optional(),
  logRetentionDays: z.number().min(1).max(30).optional(),
})

const UpdateWorkerStateSchema = z.object({
  workspaceId: z.string(),
  workerType: z.string(),
  enabled: z.boolean(),
  currentEnabledWorkers: z.array(z.string()),
})

const UpdateWorkerSettingsSchema = z.object({
  workspaceId: z.string(),
  workerType: z.enum(['fetcher', 'suggestion', 'apply', 'logger', 'maintain']),
  settings: z.record(z.string(), z.unknown()),
})

/**
 * Register a new agent for the workspace
 */
export const registerAgentAction = adminAction
  .schema(RegisterAgentSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    const result = await agentManagementService.registerNewAgent(
      ctx.workspaceId,
      ctx.userId,
      data.name,
      data.expiresInDays
    )

    // Get installation instructions
    const instructions = agentManagementService.getInstallationInstructions(result.api_key)

    revalidatePath('/settings/agents')

    return {
      ...result,
      installation: instructions,
    }
  })

/**
 * Enable or disable agent
 */
export const toggleAgentAction = adminAction
  .schema(ToggleAgentSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Security: Validate workspace matches authenticated context
    if (data.workspaceId !== ctx.workspaceId) {
      throw new Error('Workspace mismatch')
    }

    await agentManagementService.setAgentEnabled(
      ctx.workspaceId,
      data.enabled
    )

    revalidatePath('/settings/agents')

    return {
      success: true,
      enabled: data.enabled,
    }
  })

/**
 * Trigger a manual task
 */
export const triggerTaskAction = adminAction
  .schema(TriggerTaskSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Security: Validate workspace matches authenticated context
    if (data.workspaceId !== ctx.workspaceId) {
      throw new Error('Workspace mismatch')
    }

    const taskId = await agentManagementService.triggerManualTask(
      ctx.workspaceId,
      data.taskType,
      ctx.userId
    )

    revalidatePath('/settings/agents')

    return {
      success: true,
      taskId,
    }
  })

/**
 * Retry failed tasks
 */
export const retryFailedTasksAction = adminAction
  .schema(RetryFailedTasksSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Security: Validate workspace matches authenticated context
    if (data.workspaceId !== ctx.workspaceId) {
      throw new Error('Workspace mismatch')
    }

    const count = await agentManagementService.retryFailedTasksForType(
      ctx.workspaceId,
      data.taskType
    )

    revalidatePath('/settings/agents')

    return {
      success: true,
      retriedCount: count,
    }
  })

/**
 * Update agent configuration
 */
export const updateAgentConfigAction = adminAction
  .schema(UpdateConfigSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Security: Validate workspace matches authenticated context
    if (data.workspaceId !== ctx.workspaceId) {
      throw new Error('Workspace mismatch')
    }

    await agentManagementService.updateAgentConfiguration(
      ctx.workspaceId,
      ctx.userId,
      {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        enabledTaskTypes: data.enabledTaskTypes as any,
        taskPollIntervalMs: data.taskPollIntervalMs,
        heartbeatIntervalMs: data.heartbeatIntervalMs,
        maxConcurrentTasks: data.maxConcurrentTasks,
        logLevel: data.logLevel,
        logRetentionDays: data.logRetentionDays,
      }
    )

    revalidatePath('/settings/agents')

    return {
      success: true,
    }
  })

/**
 * Update individual worker state
 */
export const updateWorkerStateAction = adminAction
  .schema(UpdateWorkerStateSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Security: Validate workspace matches authenticated context
    if (data.workspaceId !== ctx.workspaceId) {
      throw new Error('Workspace mismatch')
    }

    // Start with the current list of enabled workers
    let enabledWorkers = [...data.currentEnabledWorkers]

    if (data.enabled) {
      // Add the worker if not already in the list
      if (!enabledWorkers.includes(data.workerType)) {
        enabledWorkers.push(data.workerType)
      }
    } else {
      // Remove the worker from the list
      enabledWorkers = enabledWorkers.filter((w: string) => w !== data.workerType)
    }

    // Update configuration with the new list
    await agentManagementService.updateAgentConfiguration(
      ctx.workspaceId,
      ctx.userId,
      {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        enabledTaskTypes: enabledWorkers as any,
      }
    )

    revalidatePath('/settings/agents')

    return {
      success: true,
      enabledWorkers,
    }
  })

// Default worker settings when none exist
// schedule_interval_ms = how often the worker creates tasks
const DEFAULT_WORKER_SETTINGS: WorkerSettings = {
  fetcher: { enabled: true, schedule_interval_ms: 28800000 },       // 8 hours
  suggestion: { enabled: true, active_rules: DEFAULT_ACTIVE_SUGGESTION_RULE_IDS },
  apply: { enabled: true },
  logger: { enabled: false, log_level: 'info', schedule_interval_ms: 30000 },  // 30 seconds
  maintain: { enabled: false, retention_days: 7, schedule_interval_ms: 21600000 },  // 6 hours
  filter: { enabled: true, exclusion_rules: [] },
}

/**
 * Update worker settings
 */
export const updateWorkerSettingsAction = adminAction
  .schema(UpdateWorkerSettingsSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Security: Validate workspace matches authenticated context
    if (data.workspaceId !== ctx.workspaceId) {
      throw new Error('Workspace mismatch')
    }

    // Get current config to retrieve existing worker_settings
    const config = await getAgentConfig(ctx.workspaceId)
    const currentSettings = config?.worker_settings || DEFAULT_WORKER_SETTINGS

    // Merge the new settings for the specific worker
    const updatedSettings: WorkerSettings = {
      ...currentSettings,
      [data.workerType]: {
        ...currentSettings[data.workerType],
        ...data.settings,
      },
    }

    // Update the worker settings in the database
    await updateWorkerSettings(ctx.workspaceId, updatedSettings, ctx.userId)

    revalidatePath('/settings/agents')

    return {
      success: true,
      workerSettings: updatedSettings,
    }
  })

// Schema for exclusion updates
const UpdateFilterExclusionsSchema = z.object({
  exclusions: z.array(z.object({
    id: z.string(),
    type: z.enum(['IS_EMPTY', 'IS_NOT_EMPTY', 'CONTAINS', 'DOES_NOT_CONTAIN']),
    fieldId: z.string(),
    enabled: z.boolean(),
    params: z.object({
      type: z.enum(['IS_EMPTY', 'IS_NOT_EMPTY', 'CONTAINS', 'DOES_NOT_CONTAIN']),
      text: z.string().optional(),
      caseSensitive: z.boolean().optional(),
    }).optional(),
  })),
})

/**
 * Update filter worker exclusion rules
 *
 * Exclusions are evaluated at sync-time to prevent candidates from being
 * created for work items matching the configured rules.
 */
export const updateFilterExclusionsAction = adminAction
  .schema(UpdateFilterExclusionsSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Validate exclusions using shared validation logic
    const validatedExclusions = validateExclusions(data.exclusions) as ExclusionConfig[]

    // Update the filter worker settings with the new exclusion rules
    await updateFilterWorkerSettings(
      ctx.workspaceId,
      { exclusion_rules: validatedExclusions },
      ctx.userId
    )

    revalidatePath('/settings/agents')

    return {
      success: true,
      exclusions: validatedExclusions,
    }
  })