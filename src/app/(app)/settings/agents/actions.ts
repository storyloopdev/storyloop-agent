'use server'

import { z } from 'zod'
import { adminAction } from '@/lib/actions'
import { agentManagementService } from '@/lib/services/agent-management.service'
import { revalidatePath } from 'next/cache'

// Schema definitions
const RegisterAgentSchema = z.object({
  name: z.string().optional(),
  expiresInDays: z.number().optional(),
})

const RotateKeySchema = z.object({
  workspaceId: z.string(),
})

const ToggleAgentSchema = z.object({
  workspaceId: z.string(),
  enabled: z.boolean(),
})

const TriggerTaskSchema = z.object({
  workspaceId: z.string(),
  taskType: z.enum(['fetcher', 'suggestion', 'apply']),
})

const RetryFailedTasksSchema = z.object({
  workspaceId: z.string(),
  taskType: z.enum(['fetcher', 'suggestion', 'apply']).optional(),
})

const UpdateConfigSchema = z.object({
  workspaceId: z.string(),
  enabledTaskTypes: z.array(z.string()).optional(),
  pollIntervalMs: z.number().optional(),
  heartbeatIntervalMs: z.number().optional(),
  maxConcurrentTasks: z.number().optional(),
  logLevel: z.enum(['debug', 'info', 'warn', 'error']).optional(),
  logRetentionDays: z.number().min(1).max(30).optional(),
  logCleanupIntervalMs: z.number().min(300000).optional(), // Minimum 5 minutes
})

const UpdateWorkerStateSchema = z.object({
  workspaceId: z.string(),
  workerType: z.string(),
  enabled: z.boolean(),
  currentEnabledWorkers: z.array(z.string()),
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
 * Rotate agent API key
 */
export const rotateAgentKeyAction = adminAction
  .schema(RotateKeySchema)
  .action(async ({ parsedInput: data, ctx }) => {
    const result = await agentManagementService.rotateKey(
      data.workspaceId,
      ctx.userId
    )

    // Get installation instructions with new key
    const instructions = agentManagementService.getInstallationInstructions(result.apiKey)

    revalidatePath('/settings/agents')

    return {
      apiKey: result.apiKey,
      keyPrefix: result.keyPrefix,
      installation: instructions,
    }
  })

/**
 * Enable or disable agent
 */
export const toggleAgentAction = adminAction
  .schema(ToggleAgentSchema)
  .action(async ({ parsedInput: data }) => {
    await agentManagementService.setAgentEnabled(
      data.workspaceId,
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
    const taskId = await agentManagementService.triggerManualTask(
      data.workspaceId,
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
  .action(async ({ parsedInput: data }) => {
    const count = await agentManagementService.retryFailedTasksForType(
      data.workspaceId,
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
    await agentManagementService.updateAgentConfiguration(
      data.workspaceId,
      ctx.userId,
      {
        enabledTaskTypes: data.enabledTaskTypes as any,
        pollIntervalMs: data.pollIntervalMs,
        heartbeatIntervalMs: data.heartbeatIntervalMs,
        maxConcurrentTasks: data.maxConcurrentTasks,
        logLevel: data.logLevel,
        logRetentionDays: data.logRetentionDays,
        logCleanupIntervalMs: data.logCleanupIntervalMs,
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
      data.workspaceId,
      ctx.userId,
      {
        enabledTaskTypes: enabledWorkers as any,
        pollIntervalMs: undefined,
        heartbeatIntervalMs: undefined,
        maxConcurrentTasks: undefined,
      }
    )

    revalidatePath('/settings/agents')

    return {
      success: true,
      enabledWorkers,
    }
  })