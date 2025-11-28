/**
 * Query helpers for agent version management
 */

// Note: All agent queries use admin client since agent tables don't have user-facing RLS policies
import { createSupabaseAdminClient } from '@/lib/db/supabase'

export interface AgentVersion {
  id: string
  version: string
  release_tag: string
  binary_url: string
  checksum_sha256: string
  release_notes: string | null
  published_at: string
  is_stable: boolean
  min_compatible_version: string | null
  created_at: string
}

export interface AgentVersionRollout {
  id: string
  version_id: string
  rollout_percentage: number
  is_recommended: boolean
  is_required: boolean
  updated_at: string
  created_at: string
}

export interface VersionWithRollout extends AgentVersion {
  rollout: AgentVersionRollout | null
}

/**
 * Get the recommended version for agents to use
 */
export async function getRecommendedVersion(): Promise<VersionWithRollout | null> {
  const supabase = await createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agent_versions')
    .select(
      `
      *,
      rollout:agent_version_rollouts!inner(*)
    `
    )
    .eq('is_stable', true)
    .eq('rollout.is_recommended', true)
    .maybeSingle()

  if (error) {
    console.error('[agent-versions] Failed to get recommended version:', error)
    return null
  }

  return data as VersionWithRollout | null
}

/**
 * Get all published versions (for admin UI)
 */
export async function getAllVersions(): Promise<VersionWithRollout[]> {
  const supabase = await createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agent_versions')
    .select(
      `
      *,
      rollout:agent_version_rollouts(*)
    `
    )
    .order('published_at', { ascending: false })

  if (error) {
    console.error('[agent-versions] Failed to get all versions:', error)
    return []
  }

  return data as VersionWithRollout[]
}

/**
 * Get a specific version by version string
 */
export async function getVersionByNumber(
  version: string
): Promise<VersionWithRollout | null> {
  const supabase = await createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agent_versions')
    .select(
      `
      *,
      rollout:agent_version_rollouts(*)
    `
    )
    .eq('version', version)
    .single()

  if (error) {
    console.error(`[agent-versions] Failed to get version ${version}:`, error)
    return null
  }

  return data as VersionWithRollout
}

/**
 * Create a new version release
 */
export async function createVersion(version: {
  version: string
  release_tag: string
  binary_url: string
  checksum_sha256: string
  release_notes?: string
  is_stable?: boolean
  min_compatible_version?: string
}): Promise<AgentVersion | null> {
  const supabase = await createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agent_versions')
    .insert({
      version: version.version,
      release_tag: version.release_tag,
      binary_url: version.binary_url,
      checksum_sha256: version.checksum_sha256,
      release_notes: version.release_notes || null,
      is_stable: version.is_stable ?? true,
      min_compatible_version: version.min_compatible_version || null,
    })
    .select()
    .single()

  if (error) {
    console.error('[agent-versions] Failed to create version:', error)
    return null
  }

  return data
}

/**
 * Update rollout configuration for a version
 */
export async function updateRollout(
  versionId: string,
  config: {
    rollout_percentage?: number
    is_recommended?: boolean
    is_required?: boolean
  }
): Promise<AgentVersionRollout | null> {
  const supabase = await createSupabaseAdminClient()

  const updateData: any = {
    updated_at: new Date().toISOString(),
  }

  if (config.rollout_percentage !== undefined) {
    updateData.rollout_percentage = config.rollout_percentage
  }
  if (config.is_recommended !== undefined) {
    updateData.is_recommended = config.is_recommended
  }
  if (config.is_required !== undefined) {
    updateData.is_required = config.is_required
  }

  const { data, error } = await supabase
    .from('agent_version_rollouts')
    .update(updateData)
    .eq('version_id', versionId)
    .select()
    .single()

  if (error) {
    console.error('[agent-versions] Failed to update rollout:', error)
    return null
  }

  return data
}

/**
 * Update workspace's agent version (called from agent heartbeat)
 * Uses admin client to bypass RLS since this is called from API key auth context
 */
export async function updateAgentVersion(
  workspaceId: string,
  version: string
): Promise<void> {
  const supabase = await createSupabaseAdminClient()

  const { error } = await supabase
    .from('workspaces')
    .update({
      agent_version: version,
    })
    .eq('id', workspaceId)

  if (error) {
    console.error(
      `[agent-versions] Failed to update workspace ${workspaceId} agent version:`,
      error
    )
  }
}

/**
 * Check if an agent should update based on rollout percentage
 * Uses agent ID hash to deterministically assign agents to rollout cohorts
 */
export function shouldAgentUpdate(
  agentId: string,
  rolloutPercentage: number
): boolean {
  if (rolloutPercentage === 0) return false
  if (rolloutPercentage === 100) return true

  // Create a simple hash from agent ID
  let hash = 0
  for (let i = 0; i < agentId.length; i++) {
    const char = agentId.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash // Convert to 32-bit integer
  }

  // Convert to 0-100 range
  const cohort = Math.abs(hash) % 100

  // Agent is in rollout cohort if its hash falls within rollout percentage
  return cohort < rolloutPercentage
}
