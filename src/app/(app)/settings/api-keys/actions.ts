'use server'

import { z } from 'zod'
import { adminAction } from '@/lib/actions'
import {
  registerAgent,
  disableAgentKey,
  enableAgentKey,
  revokeAgentKey,
  getAgentKeys,
} from '@/lib/db/queries/agent-keys'
import { revalidatePath } from 'next/cache'

// Schema for creating a new API key
const CreateApiKeySchema = z.object({
  workspaceId: z.string(),
  name: z.string().min(1, 'Name is required').max(100, 'Name must be 100 characters or less'),
  expiresInDays: z.number().int().positive().optional(),
})

// Schema for enabling/disabling/revoking a key
const KeyActionSchema = z.object({
  agentId: z.string(),
  workspaceId: z.string(),
})

/**
 * Create a new API key
 * Returns the full API key (only time it's shown!)
 */
export const createApiKeyAction = adminAction
  .schema(CreateApiKeySchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Security: Validate workspace matches authenticated context
    if (data.workspaceId !== ctx.workspaceId) {
      throw new Error('Workspace mismatch')
    }

    const result = await registerAgent(
      {
        workspace_id: ctx.workspaceId,
        name: data.name,
        expires_in_days: data.expiresInDays,
      },
      ctx.userId
    )

    revalidatePath('/settings/api-keys')
    revalidatePath('/settings/agents')

    return {
      apiKey: result.api_key,
      keyPrefix: result.key_prefix,
      agentId: result.agent_id,
    }
  })

/**
 * Disable an API key
 */
export const disableApiKeyAction = adminAction
  .schema(KeyActionSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Security: Validate workspace matches authenticated context
    if (data.workspaceId !== ctx.workspaceId) {
      throw new Error('Workspace mismatch')
    }

    await disableAgentKey(data.agentId, ctx.workspaceId)

    revalidatePath('/settings/api-keys')
    revalidatePath('/settings/agents')
  })

/**
 * Enable an API key
 */
export const enableApiKeyAction = adminAction
  .schema(KeyActionSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Security: Validate workspace matches authenticated context
    if (data.workspaceId !== ctx.workspaceId) {
      throw new Error('Workspace mismatch')
    }

    await enableAgentKey(data.agentId, ctx.workspaceId)

    revalidatePath('/settings/api-keys')
    revalidatePath('/settings/agents')
  })

/**
 * Revoke an API key permanently
 */
export const revokeApiKeyAction = adminAction
  .schema(KeyActionSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Security: Validate workspace matches authenticated context
    if (data.workspaceId !== ctx.workspaceId) {
      throw new Error('Workspace mismatch')
    }

    await revokeAgentKey(data.agentId, ctx.workspaceId, ctx.userId)

    revalidatePath('/settings/api-keys')
    revalidatePath('/settings/agents')
  })

/**
 * List all API keys for a workspace
 */
export const listApiKeysAction = adminAction
  .schema(z.object({ workspaceId: z.string() }))
  .action(async ({ parsedInput: data, ctx }) => {
    // Security: Validate workspace matches authenticated context
    if (data.workspaceId !== ctx.workspaceId) {
      throw new Error('Workspace mismatch')
    }

    const keys = await getAgentKeys(ctx.workspaceId)
    return { keys }
  })
