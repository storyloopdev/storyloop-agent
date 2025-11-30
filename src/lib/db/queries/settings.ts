import { createSupabaseAdminClient, createServerSupabaseClient } from '@/lib/supabase/server'
import type { Database } from '../database.types'
import {
  validateReviewFields,
  type ReviewFieldConfig,
} from '@shared/review-fields'
import {
  validateMetadataFields,
  type MetadataFieldConfig,
} from '@shared/metadata-fields'
import { validateScopeRules, hasScopeConfigured as checkScopeConfigured, type ScopeRule } from '@shared/scope-config'
import {
  validateExclusions,
  type ExclusionConfig,
} from '@shared/exclusions'
import {
  validateWorkItemTypeRules,
  hasWorkItemTypesConfigured as checkWorkItemTypesConfigured,
  type WorkItemTypeRule,
} from '@shared/work-item-type-config'

type WorkspaceRow = Database['public']['Tables']['workspaces']['Row']
type WorkspaceUpdate = Database['public']['Tables']['workspaces']['Update']

// Extended workspace type with optional computed/sync fields
// These fields might not be in the generated types yet but exist in the database
type WorkspaceRowWithSync = WorkspaceRow & {
  ado_last_sync_at?: string | null
  ado_last_sync_item_count?: number | null
  /** @deprecated - now uses JSONB structure */
  ado_metadata_fields?: unknown[] | null
  ado_review_fields?: unknown[] | null
  ado_scope_rules?: unknown[] | null
  ado_exclusions?: unknown[] | null
  ado_work_item_type_rules?: unknown[] | null
}

import type { AdoConfiguration } from '@/lib/db/types/settings.types'

export type { AdoConfiguration }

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
    suggestion_endpoint: workspace.suggestion_endpoint,
    suggestion_deployment: workspace.suggestion_deployment,
    suggestion_api_key_encrypted: workspace.suggestion_api_key_encrypted,
    suggestion_vote_points: workspace.suggestion_vote_points || 1,
    metadata_fields: workspace.ado_metadata_fields || [],
    scope_rules: validateScopeRules(workspace.ado_scope_rules ?? []),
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
  if (config.suggestion_endpoint !== undefined) updateData.suggestion_endpoint = config.suggestion_endpoint
  if (config.suggestion_deployment !== undefined) updateData.suggestion_deployment = config.suggestion_deployment
  if (config.suggestion_api_key_encrypted !== undefined)
    updateData.suggestion_api_key_encrypted = config.suggestion_api_key_encrypted
  if (config.suggestion_vote_points !== undefined) updateData.suggestion_vote_points = config.suggestion_vote_points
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

// ============================================================================
// REVIEW FIELDS CONFIGURATION
// ============================================================================

/**
 * Get review field configuration for a workspace
 */
export async function getReviewFieldsConfig(workspaceId: string): Promise<ReviewFieldConfig[]> {
  const workspace = await getworkspacesettings(workspaceId) as WorkspaceRowWithSync | null

  if (!workspace) {
    return []
  }

  const rawFields = workspace.ado_review_fields
  return validateReviewFields(rawFields ?? [])
}

/**
 * Update review field configuration for a workspace
 */
export async function updateReviewFieldsConfig(
  workspaceId: string,
  fields: ReviewFieldConfig[]
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('workspaces')
    .update({
      ado_review_fields: fields,
    } as any)
    .eq('id', workspaceId)

  if (error) {
    throw new Error(`Failed to update review fields config: ${error.message}`)
  }
}

/**
 * Check if review fields are configured for a workspace
 */
export async function hasReviewFieldsConfigured(workspaceId: string): Promise<boolean> {
  const fields = await getReviewFieldsConfig(workspaceId)
  return fields.length > 0
}

// ============================================================================
// METADATA FIELDS CONFIGURATION
// ============================================================================

/**
 * Get metadata field configuration for a workspace
 */
export async function getMetadataFieldsConfig(workspaceId: string): Promise<MetadataFieldConfig[]> {
  const workspace = await getworkspacesettings(workspaceId) as WorkspaceRowWithSync | null

  if (!workspace) {
    return []
  }

  const rawFields = workspace.ado_metadata_fields
  return validateMetadataFields(rawFields ?? [])
}

/**
 * Update metadata field configuration for a workspace
 */
export async function updateMetadataFieldsConfig(
  workspaceId: string,
  fields: MetadataFieldConfig[]
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('workspaces')
    .update({
      ado_metadata_fields: fields,
    } as any)
    .eq('id', workspaceId)

  if (error) {
    throw new Error(`Failed to update metadata fields config: ${error.message}`)
  }
}

/**
 * Check if metadata fields are configured for a workspace
 */
export async function hasMetadataFieldsConfigured(workspaceId: string): Promise<boolean> {
  const fields = await getMetadataFieldsConfig(workspaceId)
  return fields.length > 0
}

// ============================================================================
// SUGGESTION CONFIGURATION
// ============================================================================

/**
 * Suggestion configuration shape
 */
export interface SuggestionConfiguration {
  endpoint: string | null
  deployment: string | null
  apiKey: string | null
}

/**
 * Get Azure OpenAI / suggestion configuration for a workspace
 */
export async function getSuggestionConfiguration(workspaceId: string): Promise<SuggestionConfiguration | null> {
  const workspace = await getworkspacesettings(workspaceId) as WorkspaceRowWithSync | null

  if (!workspace) {
    return null
  }

  return {
    endpoint: workspace.suggestion_endpoint || null,
    deployment: workspace.suggestion_deployment || null,
    apiKey: workspace.suggestion_api_key_encrypted || null,
  }
}

// ============================================================================
// SCOPE (AREA PATH) CONFIGURATION
// ============================================================================

/**
 * Get scope rules configuration for a workspace
 */
export async function getScopeRulesConfig(workspaceId: string): Promise<ScopeRule[]> {
  const workspace = await getworkspacesettings(workspaceId) as WorkspaceRowWithSync | null

  if (!workspace) {
    return []
  }

  const rawRules = workspace.ado_scope_rules
  return validateScopeRules(rawRules ?? [])
}

/**
 * Update scope rules configuration for a workspace
 */
export async function updateScopeRulesConfig(
  workspaceId: string,
  rules: ScopeRule[]
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('workspaces')
    .update({
      ado_scope_rules: rules,
    } as any)
    .eq('id', workspaceId)

  if (error) {
    throw new Error(`Failed to update scope rules config: ${error.message}`)
  }
}

/**
 * Check if scope rules are configured for a workspace
 */
export async function hasScopeConfigured(workspaceId: string): Promise<boolean> {
  const rules = await getScopeRulesConfig(workspaceId)
  return checkScopeConfigured(rules)
}

// ============================================================================
// EXCLUSIONS CONFIGURATION
// ============================================================================

/**
 * Get exclusions configuration for a workspace
 */
export async function getExclusionsConfig(workspaceId: string): Promise<ExclusionConfig[]> {
  const workspace = await getworkspacesettings(workspaceId) as WorkspaceRowWithSync | null

  if (!workspace) {
    return []
  }

  const rawExclusions = workspace.ado_exclusions
  return validateExclusions(rawExclusions ?? [])
}

/**
 * Update exclusions configuration for a workspace
 */
export async function updateExclusionsConfig(
  workspaceId: string,
  exclusions: ExclusionConfig[]
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('workspaces')
    .update({
      ado_exclusions: exclusions,
    } as any)
    .eq('id', workspaceId)

  if (error) {
    throw new Error(`Failed to update exclusions config: ${error.message}`)
  }
}

/**
 * Check if exclusions are configured for a workspace
 */
export async function hasExclusionsConfigured(workspaceId: string): Promise<boolean> {
  const exclusions = await getExclusionsConfig(workspaceId)
  return exclusions.length > 0
}

// ============================================================================
// WORK ITEM TYPE RULES CONFIGURATION
// ============================================================================

/**
 * Get work item type rules configuration for a workspace
 */
export async function getWorkItemTypeRulesConfig(workspaceId: string): Promise<WorkItemTypeRule[]> {
  const workspace = await getworkspacesettings(workspaceId) as WorkspaceRowWithSync | null

  if (!workspace) {
    return []
  }

  const rawRules = workspace.ado_work_item_type_rules
  return validateWorkItemTypeRules(rawRules ?? [])
}

/**
 * Update work item type rules configuration for a workspace
 */
export async function updateWorkItemTypeRulesConfig(
  workspaceId: string,
  rules: WorkItemTypeRule[]
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('workspaces')
    .update({
      ado_work_item_type_rules: rules,
    } as any)
    .eq('id', workspaceId)

  if (error) {
    throw new Error(`Failed to update work item type rules config: ${error.message}`)
  }
}

/**
 * Check if work item type rules are configured for a workspace
 */
export async function hasWorkItemTypesConfigured(workspaceId: string): Promise<boolean> {
  const rules = await getWorkItemTypeRulesConfig(workspaceId)
  return checkWorkItemTypesConfigured(rules)
}
