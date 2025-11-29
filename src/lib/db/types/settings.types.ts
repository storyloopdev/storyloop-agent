/**
 * Settings Types
 *
 * Type definitions for ADO configuration and workspace settings.
 * Safe to import from both client and server components.
 */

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
  metadata_fields?: string[]
  pat_token_encrypted?: string
}
