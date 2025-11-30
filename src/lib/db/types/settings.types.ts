/**
 * Settings Types
 *
 * Type definitions for ADO configuration and workspace settings.
 * Safe to import from both client and server components.
 */

import type { MetadataFieldConfig } from '@shared/metadata-fields'
import type { ScopeRule } from '@shared/scope-config'

export interface AdoConfiguration {
  id?: string
  organization: string
  project: string
  team: string
  patToken: string
  lastSync?: string
  itemCount?: number
  suggestion_endpoint?: string | null
  suggestion_deployment?: string | null
  suggestion_api_key_encrypted?: string | null
  suggestion_vote_points?: number
  /** @deprecated Use metadata_fields_config instead */
  metadata_fields?: string[]
  /** Metadata field configurations (JSONB array) */
  metadata_fields_config?: MetadataFieldConfig[]
  pat_token_encrypted?: string
  /** Azure DevOps Area Path scope rules */
  scope_rules?: ScopeRule[]
}
