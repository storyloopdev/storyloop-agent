import { createSupabaseAdminClient, createSupabaseServerClient } from '../supabase'
import type { Database } from '../database.types'

type Organization = Database['public']['Tables']['organizations']['Row']
type OrganizationUpdate = Database['public']['Tables']['organizations']['Update']

// Extended organization type with optional computed/sync fields
// These fields might not be in the generated types yet but exist in the database
type OrganizationWithSync = Organization & {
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
 * Get organization settings by organization ID
 */
export async function getOrganizationSettings(organizationId: string): Promise<Organization | null> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('organizations')
    .select('*')
    .eq('id', organizationId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to get organization settings: ${error.message}`)
  }

  return data
}

/**
 * Get ADO configuration for an organization
 */
export async function getAdoConfiguration(organizationId: string): Promise<AdoConfiguration | null> {
  const org = await getOrganizationSettings(organizationId) as OrganizationWithSync | null

  if (!org) {
    return null
  }

  if (!org.ado_organization || !org.ado_project || !org.ado_pat_token_encrypted) {
    return null
  }

  return {
    id: org.id,
    organization: org.ado_organization,
    project: org.ado_project,
    team: org.ado_team || '',
    patToken: org.ado_pat_token_encrypted,
    pat_token_encrypted: org.ado_pat_token_encrypted,
    lastSync: org.ado_last_sync_at || undefined,
    itemCount: org.ado_last_sync_item_count || undefined,
    clarity_endpoint: org.clarity_endpoint,
    clarity_deployment: org.clarity_deployment,
    clarity_api_key_encrypted: org.clarity_api_key_encrypted,
    clarity_rules: org.clarity_rules || [],
    clarity_updated_at: org.clarity_updated_at || undefined,
    clarity_vote_points: org.clarity_vote_points || 1,
    metadata_fields: org.ado_metadata_fields || [],
  }
}

/**
 * Set ADO configuration for an organization (update existing)
 */
export async function setAdoConfiguration(
  organizationId: string,
  config: Partial<AdoConfiguration>
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  // Use a more permissive type for updates that includes sync fields
  type UpdateDataWithSync = OrganizationUpdate & {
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
    .from('organizations')
    .update(updateData)
    .eq('id', organizationId)

  if (error) {
    throw new Error(`Failed to update organization settings: ${error.message}`)
  }
}

/**
 * Update last sync timestamp for an organization
 */
export async function updateLastSync(organizationId: string, itemCount: number): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('organizations')
    .update({
      ado_last_sync_at: new Date().toISOString(),
      ado_last_sync_item_count: itemCount,
    } as any)
    .eq('id', organizationId)

  if (error) {
    throw new Error(`Failed to update sync info: ${error.message}`)
  }
}

/**
 * Check if ADO is configured for an organization
 */
export async function isSetupComplete(organizationId: string): Promise<boolean> {
  const config = await getAdoConfiguration(organizationId)
  return config !== null
}

/**
 * Mark setup as complete (no-op, ADO config existence indicates completion)
 */
export async function markSetupComplete(organizationId: string): Promise<void> {
  // No-op: Setup completion is determined by ADO configuration existence
  // This function is kept for backward compatibility
}

/**
 * Upsert ADO configuration (used by setup.service.ts)
 */
export async function upsertAdoConfiguration(
  organizationId: string,
  config: any
): Promise<Organization> {
  await setAdoConfiguration(organizationId, config)
  const result = await getOrganizationSettings(organizationId)
  if (!result) {
    throw new Error('Failed to retrieve organization settings after upsert')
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
  // configId is the organizationId in new schema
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
