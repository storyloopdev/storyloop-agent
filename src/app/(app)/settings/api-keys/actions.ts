'use server'

import { z } from 'zod'
import { adminAction } from '@/lib/actions'
import {
  registerAgent,
  rotateAgentKey,
  disableAgentKey,
  enableAgentKey,
  revokeAgentKey,
  getAgentKeys,
} from '@/lib/db/queries/agent-keys'
import { revalidatePath } from 'next/cache'

// Schema for creating a new API key
const CreateApiKeySchema = z.object({
  workspaceId: z.string(),
  name: z.string().optional(),
  expiresInDays: z.number().int().positive().optional(),
})

// Schema for rotating an existing key
const RotateApiKeySchema = z.object({
  agentId: z.string(),
  workspaceId: z.string(),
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
    const result = await registerAgent(
      {
        workspace_id: data.workspaceId,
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
 * Rotate an existing API key
 * Returns the new full API key (only time it's shown!)
 */
export const rotateApiKeyAction = adminAction
  .schema(RotateApiKeySchema)
  .action(async ({ parsedInput: data, ctx }) => {
    const result = await rotateAgentKey(
      data.agentId,
      data.workspaceId,
      ctx.userId
    )

    revalidatePath('/settings/api-keys')
    revalidatePath('/settings/agents')

    return {
      apiKey: result.api_key,
      keyPrefix: result.key_prefix,
    }
  })

/**
 * Disable an API key
 */
export const disableApiKeyAction = adminAction
  .schema(KeyActionSchema)
  .action(async ({ parsedInput: data }) => {
    await disableAgentKey(data.agentId, data.workspaceId)

    revalidatePath('/settings/api-keys')
    revalidatePath('/settings/agents')
  })

/**
 * Enable an API key
 */
export const enableApiKeyAction = adminAction
  .schema(KeyActionSchema)
  .action(async ({ parsedInput: data }) => {
    await enableAgentKey(data.agentId, data.workspaceId)

    revalidatePath('/settings/api-keys')
    revalidatePath('/settings/agents')
  })

/**
 * Revoke an API key permanently
 */
export const revokeApiKeyAction = adminAction
  .schema(KeyActionSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    await revokeAgentKey(data.agentId, data.workspaceId, ctx.userId)

    revalidatePath('/settings/api-keys')
    revalidatePath('/settings/agents')
  })

/**
 * List all API keys for a workspace
 */
export const listApiKeysAction = adminAction
  .schema(z.object({ workspaceId: z.string() }))
  .action(async ({ parsedInput: data }) => {
    const keys = await getAgentKeys(data.workspaceId)
    return { keys }
  })
