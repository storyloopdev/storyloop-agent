import { createSupabaseAdminClient, createSupabaseServerClient } from '@/lib/supabase/server'
import type { Database } from '../database.types'

type WorkspaceRow = Database['public']['Tables']['workspaces']['Row']
type WorkspaceUpdate = Database['public']['Tables']['workspaces']['Update']

// Extended workspace type with optional computed/sync fields
// These fields might not be in the generated types yet but exist in the database
type WorkspaceRowWithSync = WorkspaceRow & {
  ado_last_sync_at?: string | null
  ado_last_sync_item_count?: number | null
  ado_metadata_fields?: string[] | null
}

export interface AdoConfiguration {
  id?: string
  organization: string
  project: string
  team: string
  patToken: string
  lastSync?: string
  itemCount?: number
  clarity_endpoint?: string | null
  clarity_deployment?: string | null
  clarity_api_key_encrypted?: string | null
  clarity_rules?: string[]
  clarity_updated_at?: string | null
  clarity_vote_points?: number
  metadata_fields?: string[]
  pat_token_encrypted?: string
}

/**
 * get workspace settings by workspace ID
 */
export async function getworkspacesettings(workspaceId: string): Promise<WorkspaceRow | null> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('workspaces')
    .select('*')
    .eq('id', workspaceId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to get workspace settings: ${error.message}`)
  }

  return data
}

/**
 * Get ADO configuration for a workspace
 */
export async function getAdoConfiguration(workspaceId: string): Promise<AdoConfiguration | null> {
  const workspace = await getworkspacesettings(workspaceId) as WorkspaceRowWithSync | null

  if (!workspace) {
    return null
  }

  if (!workspace.ado_organization || !workspace.ado_project || !workspace.ado_pat_token_encrypted) {
    return null
  }

  return {
    id: workspace.id,
    organization: workspace.ado_organization,
    project: workspace.ado_project,
    team: workspace.ado_team || '',
    patToken: workspace.ado_pat_token_encrypted,
    pat_token_encrypted: workspace.ado_pat_token_encrypted,
    lastSync: workspace.ado_last_sync_at || undefined,
    itemCount: workspace.ado_last_sync_item_count || undefined,
    clarity_endpoint: workspace.clarity_endpoint,
    clarity_deployment: workspace.clarity_deployment,
    clarity_api_key_encrypted: workspace.clarity_api_key_encrypted,
    clarity_rules: workspace.clarity_rules || [],
    clarity_updated_at: workspace.clarity_updated_at || undefined,
    clarity_vote_points: workspace.clarity_vote_points || 1,
    metadata_fields: workspace.ado_metadata_fields || [],
  }
}

/**
 * Set ADO configuration for a workspace (update existing)
 */
export async function setAdoConfiguration(
  workspaceId: string,
  config: Partial<AdoConfiguration>
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  // Use a more permissive type for updates that includes sync fields
  type UpdateDataWithSync = WorkspaceUpdate & {
    ado_last_sync_at?: string
    ado_last_sync_item_count?: number
    ado_metadata_fields?: string[]
  }

  const updateData: UpdateDataWithSync = {}

  if (config.organization) updateData.ado_organization = config.organization
  if (config.project) updateData.ado_project = config.project
  if (config.team !== undefined) updateData.ado_team = config.team
  if (config.patToken || config.pat_token_encrypted) {
    updateData.ado_pat_token_encrypted = config.patToken || config.pat_token_encrypted
  }
  if (config.lastSync !== undefined) updateData.ado_last_sync_at = config.lastSync
  if (config.itemCount !== undefined) updateData.ado_last_sync_item_count = config.itemCount
  if (config.clarity_endpoint !== undefined) updateData.clarity_endpoint = config.clarity_endpoint
  if (config.clarity_deployment !== undefined) updateData.clarity_deployment = config.clarity_deployment
  if (config.clarity_api_key_encrypted !== undefined)
    updateData.clarity_api_key_encrypted = config.clarity_api_key_encrypted
  if (config.clarity_rules !== undefined) updateData.clarity_rules = config.clarity_rules
  if (config.clarity_updated_at !== undefined) updateData.clarity_updated_at = config.clarity_updated_at
  if (config.clarity_vote_points !== undefined) updateData.clarity_vote_points = config.clarity_vote_points
  if (config.metadata_fields !== undefined) updateData.ado_metadata_fields = config.metadata_fields

  const { error } = await supabase
    .from('workspaces')
    .update(updateData)
    .eq('id', workspaceId)

  if (error) {
    throw new Error(`Failed to update workspace settings: ${error.message}`)
  }
}

/**
 * Update last sync timestamp for a workspace
 */
export async function updateLastSync(workspaceId: string, itemCount: number): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('workspaces')
    .update({
      ado_last_sync_at: new Date().toISOString(),
      ado_last_sync_item_count: itemCount,
    } as any)
    .eq('id', workspaceId)

  if (error) {
    throw new Error(`Failed to update sync info: ${error.message}`)
  }
}

/**
 * Check if ADO is configured for a workspace
 */
export async function isSetupComplete(workspaceId: string): Promise<boolean> {
  const config = await getAdoConfiguration(workspaceId)
  return config !== null
}

/**
 * Mark setup as complete (no-op, ADO config existence indicates completion)
 */
export async function markSetupComplete(workspaceId: string): Promise<void> {
  // No-op: Setup completion is determined by ADO configuration existence
  // This function is kept for backward compatibility
}

/**
 * Upsert ADO configuration (used by setup.service.ts)
 */
export async function upsertAdoConfiguration(
  workspaceId: string,
  config: Partial<AdoConfiguration>
): Promise<WorkspaceRow> {
  await setAdoConfiguration(workspaceId, config)
  const result = await getworkspacesettings(workspaceId)
  if (!result) {
    throw new Error('Failed to retrieve workspace settings after upsert')
  }
  return result
}

/**
 * Update sync info (used by setup.service.ts)
 */
export async function updateSyncInfo(
  configId: string,
  itemCount: number,
  options: { markComplete?: boolean } = {}
): Promise<void> {
  // configId is the workspaceId in new schema
  await updateLastSync(configId, itemCount)
  if (options.markComplete) {
    await markSetupComplete(configId)
  }
}

/**
 * Clear setup completion (no-op, kept for backward compatibility)
 */
export async function clearSetupComplete(configId: string): Promise<void> {
  // No-op: Setup completion is determined by ADO configuration existence
  // This function is kept for backward compatibility
}
