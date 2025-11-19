// @ts-nocheck - Agent tables not yet in database.types.ts
import { createServerSupabaseClient, createSupabaseAdminClient } from '@/lib/db/supabase'
import type {
  AgentKey,
  AgentConfig,
  RegisterAgentRequest,
  RegisterAgentResponse,
} from '@/lib/db/types/agent.types'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'

/**
 * Generate a secure agent API key
 */
export function generateAgentKey(): string {
  // Format: agnt_<32 random hex chars>
  const randomBytes = crypto.randomBytes(16)
  const key = `agnt_${randomBytes.toString('hex')}`
  return key
}

/**
 * Hash an API key for secure storage
 */
export async function hashApiKey(apiKey: string): Promise<string> {
  return bcrypt.hash(apiKey, 10)
}

/**
 * Verify an API key against its hash
 */
export async function verifyApiKey(
  apiKey: string,
  keyHash: string
): Promise<boolean> {
  return bcrypt.compare(apiKey, keyHash)
}

/**
 * Register a new agent for a workspace
 */
export async function registerAgent(
  request: RegisterAgentRequest,
  userId: string
): Promise<RegisterAgentResponse> {
  const supabase = await createSupabaseAdminClient()

  // Generate API key
  const apiKey = generateAgentKey()
  const keyHash = await hashApiKey(apiKey)
  const keyPrefix = apiKey.slice(0, 12) // "agnt_abc..."

  // Calculate expiration if specified
  const expiresAt = request.expires_in_days
    ? new Date(Date.now() + request.expires_in_days * 24 * 60 * 60 * 1000).toISOString()
    : null

  // First, disable any existing active keys for this workspace
  await supabase
    .from('agent_keys' as any)
    .update({ enabled: false })
    .eq('workspace_id', request.workspace_id)
    .eq('enabled', true)

  // Create new agent key
  const { data: agentKey, error } = await supabase
    .from('agent_keys' as any)
    .insert({
      workspace_id: request.workspace_id,
      key_hash: keyHash,
      key_prefix: keyPrefix,
      name: request.name || `Agent ${new Date().toLocaleDateString()}`,
      enabled: true,
      expires_at: expiresAt,
      created_by: userId,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to register agent: ${error.message}`)
  }

  // Create default config for the workspace if it doesn't exist
  // Check if config already exists
  const { data: existingConfig } = await supabase
    .from('agent_configs' as any)
    .select('id')
    .eq('workspace_id', request.workspace_id)
    .single()

  if (!existingConfig) {
    await supabase
      .from('agent_configs' as any)
      .insert({
        workspace_id: request.workspace_id,
        updated_by: userId,
      })
  }

  // Generate installation command
  const installCommand = `curl -fsSL https://adno.dev/install.sh | bash -s -- --api-key ${apiKey}`

  return {
    api_key: apiKey,
    key_prefix: keyPrefix,
    agent_id: agentKey.id,
    install_command: installCommand,
  }
}

/**
 * Authenticate an agent by API key
 */
export async function authenticateAgent(apiKey: string): Promise<{
  workspace_id: string
  workspace_name: string
  agent_id: string
  enabled: boolean
  config_version: string
} | null> {
  const supabase = await createSupabaseAdminClient()

  // Get all agent keys (we'll verify the hash in memory)
  const { data: agentKeys, error } = await supabase
    .from('agent_keys' as any)
    .select(`
      id,
      workspace_id,
      key_hash,
      enabled,
      expires_at,
      workspaces!inner (
        name
      )
    `)
    .eq('enabled', true)

  if (error || !agentKeys) {
    console.error('Failed to fetch agent keys:', error)
    return null
  }

  // Find matching key by verifying hash
  let matchingKey = null
  for (const key of agentKeys) {
    const isMatch = await verifyApiKey(apiKey, key.key_hash)
    if (isMatch) {
      matchingKey = key
      break
    }
  }

  if (!matchingKey) {
    return null
  }

  // Check if key has expired
  if (matchingKey.expires_at && new Date(matchingKey.expires_at) < new Date()) {
    return null
  }

  // Update last_used_at
  await supabase
    .from('agent_keys' as any)
    .update({ last_used_at: new Date().toISOString() })
    .eq('id', matchingKey.id)

  // Get config version
  const { data: config } = await supabase
    .from('agent_configs' as any)
    .select('config_version')
    .eq('workspace_id', matchingKey.workspace_id)
    .single()

  return {
    workspace_id: matchingKey.workspace_id,
    workspace_name: matchingKey.workspaces.name,
    agent_id: matchingKey.id,
    enabled: matchingKey.enabled,
    config_version: config?.config_version || 'v1',
  }
}

/**
 * Get agent keys for a workspace
 */
export async function getAgentKeys(workspaceId: string): Promise<AgentKey[]> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('agent_keys' as any)
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to get agent keys: ${error.message}`)
  }

  return data || []
}

/**
 * Rotate an agent key
 */
export async function rotateAgentKey(
  agentId: string,
  workspaceId: string,
  userId: string
): Promise<{ api_key: string; key_prefix: string }> {
  const supabase = await createSupabaseAdminClient()

  // Generate new API key
  const newApiKey = generateAgentKey()
  const keyHash = await hashApiKey(newApiKey)
  const keyPrefix = newApiKey.slice(0, 12)

  // Update the agent key
  const { error } = await supabase
    .from('agent_keys' as any)
    .update({
      key_hash: keyHash,
      key_prefix: keyPrefix,
      last_used_at: null, // Reset last used
    })
    .eq('id', agentId)
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to rotate agent key: ${error.message}`)
  }

  return {
    api_key: newApiKey,
    key_prefix: keyPrefix,
  }
}

/**
 * Disable an agent key
 */
export async function disableAgentKey(
  agentId: string,
  workspaceId: string
): Promise<void> {
  const supabase = await createServerSupabaseClient()

  const { error } = await supabase
    .from('agent_keys' as any)
    .update({ enabled: false })
    .eq('id', agentId)
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to disable agent key: ${error.message}`)
  }
}

/**
 * Enable an agent key
 */
export async function enableAgentKey(
  agentId: string,
  workspaceId: string
): Promise<void> {
  const supabase = await createServerSupabaseClient()

  // First disable any other active keys
  await supabase
    .from('agent_keys' as any)
    .update({ enabled: false })
    .eq('workspace_id', workspaceId)
    .eq('enabled', true)

  // Enable the specified key
  const { error } = await supabase
    .from('agent_keys' as any)
    .update({ enabled: true })
    .eq('id', agentId)
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to enable agent key: ${error.message}`)
  }
}

/**
 * Revoke an agent key permanently
 */
export async function revokeAgentKey(
  agentId: string,
  workspaceId: string,
  userId: string
): Promise<void> {
  const supabase = await createServerSupabaseClient()

  const { error } = await supabase
    .from('agent_keys' as any)
    .update({
      enabled: false,
      revoked_at: new Date().toISOString(),
      revoked_by: userId,
    })
    .eq('id', agentId)
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to revoke agent key: ${error.message}`)
  }
}

/**
 * Get active agent for a workspace
 */
export async function getActiveAgent(workspaceId: string): Promise<AgentKey | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('agent_keys' as any)
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('enabled', true)
    .single()

  if (error) {
    // No active agent is not an error
    if (error.code === 'PGRST116') {
      return null
    }
    throw new Error(`Failed to get active agent: ${error.message}`)
  }

  return data
}