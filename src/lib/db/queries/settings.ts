import { createSupabaseAdminClient } from '../supabase'
import type { Database } from '../database.types'

type Setting = Database['public']['Tables']['settings']['Row']
type SettingInsert = Database['public']['Tables']['settings']['Insert']
type SettingUpdate = Database['public']['Tables']['settings']['Update']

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
  setup_complete?: boolean
  pat_token_encrypted?: string
}

/**
 * Get the first (and typically only) settings record
 */
export async function getSettings(): Promise<Setting | null> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('settings')
    .select('*')
    .limit(1)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to get settings: ${error.message}`)
  }

  return data
}

/**
 * Get ADO configuration
 */
export async function getAdoConfiguration(): Promise<AdoConfiguration | null> {
  const settings = await getSettings()

  if (!settings) {
    return null
  }

  if (!settings.organization || !settings.project || !settings.pat_token_encrypted) {
    return null
  }

  return {
    id: settings.id,
    organization: settings.organization,
    project: settings.project,
    team: settings.team || '',
    patToken: settings.pat_token_encrypted,
    pat_token_encrypted: settings.pat_token_encrypted,
    lastSync: settings.last_sync_at || undefined,
    itemCount: settings.last_sync_item_count || undefined,
    clarity_endpoint: settings.clarity_endpoint,
    clarity_deployment: settings.clarity_deployment,
    clarity_api_key_encrypted: settings.clarity_api_key_encrypted,
    clarity_rules: settings.clarity_rules || [],
    clarity_updated_at: settings.clarity_updated_at || undefined,
    clarity_vote_points: settings.clarity_vote_points || 1,
    metadata_fields: settings.metadata_fields || [],
    setup_complete: settings.setup_complete || false,
  }
}

/**
 * Set ADO configuration (upsert)
 */
export async function setAdoConfiguration(config: Partial<AdoConfiguration>): Promise<void> {
  const supabase = createSupabaseAdminClient()
  const existing = await getSettings()

  const updateData: any = {}

  if (config.organization) updateData.organization = config.organization
  if (config.project) updateData.project = config.project
  if (config.team !== undefined) updateData.team = config.team
  if (config.patToken || config.pat_token_encrypted) {
    updateData.pat_token_encrypted = config.patToken || config.pat_token_encrypted
  }
  if (config.lastSync !== undefined) updateData.last_sync_at = config.lastSync
  if (config.itemCount !== undefined) updateData.last_sync_item_count = config.itemCount
  if (config.clarity_endpoint !== undefined) updateData.clarity_endpoint = config.clarity_endpoint
  if (config.clarity_deployment !== undefined) updateData.clarity_deployment = config.clarity_deployment
  if (config.clarity_api_key_encrypted !== undefined) updateData.clarity_api_key_encrypted = config.clarity_api_key_encrypted
  if (config.clarity_rules !== undefined) updateData.clarity_rules = config.clarity_rules
  if (config.clarity_updated_at !== undefined) updateData.clarity_updated_at = config.clarity_updated_at
  if (config.clarity_vote_points !== undefined) updateData.clarity_vote_points = config.clarity_vote_points
  if (config.metadata_fields !== undefined) updateData.metadata_fields = config.metadata_fields
  if (config.setup_complete !== undefined) updateData.setup_complete = config.setup_complete

  if (existing) {
    // Update existing record
    const { error } = await supabase
      .from('settings')
      .update(updateData)
      .eq('id', existing.id)

    if (error) {
      throw new Error(`Failed to update settings: ${error.message}`)
    }
  } else {
    // Insert new record - require org, project, pat_token_encrypted
    if (!config.organization || !config.project || !(config.patToken || config.pat_token_encrypted)) {
      throw new Error('organization, project, and patToken are required for new settings')
    }

    const insertData: SettingInsert = {
      organization: config.organization,
      project: config.project,
      team: config.team || null,
      pat_token_encrypted: config.patToken || config.pat_token_encrypted!,
      ...updateData,
    }

    const { error } = await supabase
      .from('settings')
      .insert(insertData)

    if (error) {
      throw new Error(`Failed to create settings: ${error.message}`)
    }
  }
}

/**
 * Update last sync timestamp
 */
export async function updateLastSync(itemCount: number): Promise<void> {
  const supabase = createSupabaseAdminClient()
  const existing = await getSettings()

  if (!existing) {
    throw new Error('Settings not found - cannot update sync info')
  }

  const { error } = await supabase
    .from('settings')
    .update({
      last_sync_at: new Date().toISOString(),
      last_sync_item_count: itemCount,
    })
    .eq('id', existing.id)

  if (error) {
    throw new Error(`Failed to update sync info: ${error.message}`)
  }
}

/**
 * Check if setup is complete
 */
export async function isSetupComplete(): Promise<boolean> {
  const settings = await getSettings()
  return settings?.setup_complete === true
}

/**
 * Mark setup as complete
 */
export async function markSetupComplete(): Promise<void> {
  const supabase = createSupabaseAdminClient()
  const existing = await getSettings()

  if (!existing) {
    throw new Error('Settings not found - cannot mark setup complete')
  }

  const { error } = await supabase
    .from('settings')
    .update({ setup_complete: true })
    .eq('id', existing.id)

  if (error) {
    throw new Error(`Failed to mark setup complete: ${error.message}`)
  }
}

/**
 * List all settings (returns array with 0 or 1 item)
 */
export async function listSettings(): Promise<Setting[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('settings')
    .select('*')

  if (error) {
    throw new Error(`Failed to list settings: ${error.message}`)
  }

  return data
}

/**
 * Upsert ADO configuration (used by setup.service.ts)
 */
export async function upsertAdoConfiguration(config: any): Promise<Setting> {
  await setAdoConfiguration(config)
  const result = await getSettings()
  if (!result) {
    throw new Error('Failed to retrieve settings after upsert')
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
  await updateLastSync(itemCount)
  if (options.markComplete) {
    await markSetupComplete()
  }
}

/**
 * Clear setup completion (used by setup.service.ts)
 */
export async function clearSetupComplete(configId: string): Promise<void> {
  const supabase = createSupabaseAdminClient()
  const existing = await getSettings()

  if (!existing) {
    return // Nothing to clear
  }

  const { error } = await supabase
    .from('settings')
    .update({ setup_complete: false })
    .eq('id', existing.id)

  if (error) {
    throw new Error(`Failed to clear setup complete: ${error.message}`)
  }
}

// Legacy compatibility exports (no longer used but kept for backward compatibility)
export const SETTING_KEYS = {
  ADO_ORGANIZATION: 'ado.organization',
  ADO_PROJECT: 'ado.project',
  ADO_TEAM: 'ado.team',
  ADO_PAT_TOKEN: 'ado.patToken',
  ADO_LAST_SYNC: 'ado.lastSync',
  ADO_ITEM_COUNT: 'ado.itemCount',
  SETUP_COMPLETE: 'setup.complete',
  CLARITY_ENDPOINT: 'clarity.endpoint',
  CLARITY_DEPLOYMENT: 'clarity.deployment',
  CLARITY_API_KEY: 'clarity.apiKey',
  CLARITY_RULES: 'clarity.rules',
  CLARITY_UPDATED_AT: 'clarity.updatedAt',
  CLARITY_VOTE_POINTS: 'clarity.votePoints',
  METADATA_FIELDS: 'metadata.fields',
} as const
