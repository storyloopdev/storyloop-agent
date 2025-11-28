// @ts-nocheck - Agent tables not yet in database.types.ts
// Note: All agent queries use admin client since agent tables don't have user-facing RLS policies
import { createSupabaseAdminClient } from '@/lib/db/supabase'
import type {
  AgentKey,
  AgentConfig,
  RegisterAgentRequest,
  RegisterAgentResponse,
} from '@/lib/db/types/agent.types'
import crypto from 'crypto'

/**
 * Generate a secure agent API key
 * Format: agnt_<32 random hex chars> (128-bit entropy)
 */
export function generateAgentKey(): string {
  const randomBytes = crypto.randomBytes(16)
  return `agnt_${randomBytes.toString('hex')}`
}

/**
 * Hash an API key for storage and lookup
 * Uses SHA-256 (deterministic) for O(1) database lookups
 * Note: bcrypt is unnecessary for high-entropy (128-bit) tokens
 */
export function hashApiKey(apiKey: string): string {
  return crypto.createHash('sha256').update(apiKey).digest('hex')
}

/**
 * Register a new agent for a workspace
 */
export async function registerAgent(
  request: RegisterAgentRequest,
  userId: string
): Promise<RegisterAgentResponse> {
  const supabase = await createSupabaseAdminClient()

  // Generate API key and compute SHA-256 hash for storage
  const apiKey = generateAgentKey()
  const keyHash = hashApiKey(apiKey)
  const keyPrefix = apiKey.slice(0, 12) // Display prefix only

  // Calculate expiration if specified
  const expiresAt = request.expires_in_days
    ? new Date(Date.now() + request.expires_in_days * 24 * 60 * 60 * 1000).toISOString()
    : null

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
 * Uses O(1) hash lookup - computes SHA-256 and queries by indexed hash
 */
export async function authenticateAgent(apiKey: string): Promise<{
  workspace_id: string
  workspace_name: string
  agent_id: string
  enabled: boolean
  config_version: string
} | null> {
  const supabase = await createSupabaseAdminClient()

  // Compute SHA-256 hash for O(1) lookup
  const keyHash = hashApiKey(apiKey)

  // Single indexed query - no loops, no bcrypt comparisons
  const { data: agentKey, error } = await supabase
    .from('agent_keys' as any)
    .select(`
      id,
      workspace_id,
      enabled,
      expires_at,
      workspaces!inner (
        name
      )
    `)
    .eq('key_hash', keyHash)
    .eq('enabled', true)
    .single()

  if (error || !agentKey) {
    return null
  }

  // Check if key has expired
  if (agentKey.expires_at && new Date(agentKey.expires_at) < new Date()) {
    return null
  }

  // Get config version
  const { data: config } = await supabase
    .from('agent_configs' as any)
    .select('config_version')
    .eq('workspace_id', agentKey.workspace_id)
    .single()

  return {
    workspace_id: agentKey.workspace_id,
    workspace_name: agentKey.workspaces.name,
    agent_id: agentKey.id,
    enabled: agentKey.enabled,
    config_version: config?.config_version || 'v1',
  }
}

/**
 * Get agent keys for a workspace
 */
export async function getAgentKeys(workspaceId: string): Promise<AgentKey[]> {
  const supabase = await createSupabaseAdminClient()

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
 * Disable an agent key
 */
export async function disableAgentKey(
  agentId: string,
  workspaceId: string
): Promise<void> {
  const supabase = await createSupabaseAdminClient()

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
  const supabase = await createSupabaseAdminClient()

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
  const supabase = await createSupabaseAdminClient()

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
 * If multiple active keys exist, returns the most recently created one
 */
export async function getActiveAgent(workspaceId: string): Promise<AgentKey | null> {
  const supabase = await createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agent_keys' as any)
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('enabled', true)
    .order('created_at', { ascending: false })
    .limit(1)

  if (error) {
    throw new Error(`Failed to get active agent: ${error.message}`)
  }

  return data && data.length > 0 ? data[0] : null
}