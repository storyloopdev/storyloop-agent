/**
 * Azure DevOps Fields API
 *
 * Provides field discovery functionality for configurable review fields.
 * Queries the Azure DevOps Fields API to get available text-compatible fields.
 */

import type { ADOConfig } from '../ado-client'
import {
  ALLOWED_ADO_FIELD_TYPES,
  MAX_SEARCH_RESULTS,
  type ADOFieldDefinition,
  type ADOFieldSearchResult,
} from '../review-fields'
import {
  ALLOWED_METADATA_FIELD_TYPES,
  MAX_SEARCH_RESULTS as MAX_METADATA_SEARCH_RESULTS,
  type MetadataFieldSearchResult,
} from '../metadata-fields'

// ============================================================================
// TYPES
// ============================================================================

interface ADOFieldsResponse {
  count: number
  value: ADOFieldDefinitionRaw[]
}

interface ADOFieldDefinitionRaw {
  referenceName: string
  name: string
  type: string
  readOnly: boolean
  description?: string
  supportedOperations?: { referenceName: string }[]
}

// ============================================================================
// API FUNCTIONS
// ============================================================================

/**
 * Fetches all available fields from Azure DevOps
 *
 * API: GET https://dev.azure.com/{org}/{project}/_apis/wit/fields?api-version=7.1
 *
 * @param config - ADO configuration with organization, project, and PAT token
 * @returns Array of all field definitions from the project
 */
export async function fetchAdoFields(config: ADOConfig): Promise<ADOFieldDefinition[]> {
  const { organization, project, patToken } = config
  const auth = Buffer.from(`:${patToken}`).toString('base64')

  try {
    const response = await fetch(
      `https://dev.azure.com/${organization}/${project}/_apis/wit/fields?api-version=7.1`,
      {
        method: 'GET',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-TFS-FedAuthRedirect': 'Suppress',
        },
      }
    )

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error('Invalid PAT token or insufficient permissions to access fields')
      }
      if (response.status === 404) {
        throw new Error('Project not found in Azure DevOps')
      }
      throw new Error(`Failed to fetch ADO fields: ${response.statusText}`)
    }

    const result: ADOFieldsResponse = await response.json()

    return (result.value || []).map((field) => ({
      referenceName: field.referenceName,
      name: field.name,
      type: field.type,
      readOnly: field.readOnly,
      description: field.description,
    }))
  } catch (error) {
    console.error('Error fetching fields from Azure DevOps:', error)
    throw error
  }
}

/**
 * Checks if a field type is allowed for review
 */
function isAllowedFieldType(type: string): boolean {
  const normalizedType = type.toLowerCase()
  return (ALLOWED_ADO_FIELD_TYPES as readonly string[]).includes(normalizedType)
}

/**
 * Calculates relevance score for search result ranking
 */
function calculateRelevanceScore(field: ADOFieldDefinition, query: string): number {
  const lowerName = field.name.toLowerCase()
  const lowerRef = field.referenceName.toLowerCase()
  const lowerQuery = query.toLowerCase()

  let score = 0

  // Exact name match (highest priority)
  if (lowerName === lowerQuery) {
    score += 100
  }
  // Name starts with query
  else if (lowerName.startsWith(lowerQuery)) {
    score += 80
  }
  // Name contains query
  else if (lowerName.includes(lowerQuery)) {
    score += 60
  }

  // Reference name contains query (lower priority)
  if (lowerRef.includes(lowerQuery)) {
    score += 20
  }

  // Boost commonly used fields
  if (field.referenceName.startsWith('System.')) {
    score += 10
  }
  if (field.referenceName.startsWith('Microsoft.VSTS.')) {
    score += 5
  }

  // Penalize read-only fields slightly
  if (field.readOnly) {
    score -= 5
  }

  return score
}

/**
 * Searches ADO fields with filtering for review-compatible types
 *
 * - Filters by allowed types (string, html, plainText) server-side
 * - Returns max 15 results sorted by relevance
 * - Marks fields that are allowed for review
 *
 * @param config - ADO configuration
 * @param query - Search query (minimum 3 characters recommended)
 * @returns Filtered and sorted search results
 */
export async function searchAdoFields(
  config: ADOConfig,
  query: string
): Promise<ADOFieldSearchResult[]> {
  const allFields = await fetchAdoFields(config)

  const normalizedQuery = query.toLowerCase().trim()

  // Filter fields that match the query
  const matchingFields = allFields.filter((field) => {
    const matchesName = field.name.toLowerCase().includes(normalizedQuery)
    const matchesRef = field.referenceName.toLowerCase().includes(normalizedQuery)
    return matchesName || matchesRef
  })

  // Map to search results with relevance scores
  const results: (ADOFieldSearchResult & { score: number })[] = matchingFields.map((field) => ({
    referenceName: field.referenceName,
    name: field.name,
    type: field.type,
    isAllowedForReview: isAllowedFieldType(field.type),
    description: field.description,
    score: calculateRelevanceScore(field, normalizedQuery),
  }))

  // Sort by: allowed types first, then by relevance score
  results.sort((a, b) => {
    // Allowed types come first
    if (a.isAllowedForReview && !b.isAllowedForReview) return -1
    if (!a.isAllowedForReview && b.isAllowedForReview) return 1

    // Then sort by relevance score
    return b.score - a.score
  })

  // Return only allowed fields, limited to max results
  // Filter out non-allowed types since we're reducing network payload
  return results
    .filter((r) => r.isAllowedForReview)
    .slice(0, MAX_SEARCH_RESULTS)
    .map(({ score, ...result }) => result) // Remove score from final result
}

/**
 * Fetches all text-compatible fields from Azure DevOps
 * Useful for displaying all available options without search
 *
 * @param config - ADO configuration
 * @returns Array of fields that can be used for review
 */
export async function fetchAllowedAdoFields(config: ADOConfig): Promise<ADOFieldSearchResult[]> {
  const allFields = await fetchAdoFields(config)

  return allFields
    .filter((field) => isAllowedFieldType(field.type))
    .map((field) => ({
      referenceName: field.referenceName,
      name: field.name,
      type: field.type,
      isAllowedForReview: true,
      description: field.description,
    }))
    .sort((a, b) => {
      // Sort by common fields first, then alphabetically
      const aIsSystem = a.referenceName.startsWith('System.')
      const bIsSystem = b.referenceName.startsWith('System.')
      if (aIsSystem && !bIsSystem) return -1
      if (!aIsSystem && bIsSystem) return 1
      return a.name.localeCompare(b.name)
    })
}

// ============================================================================
// METADATA FIELD FUNCTIONS
// ============================================================================

/**
 * Checks if a field type is allowed for metadata
 */
function isAllowedMetadataType(type: string): boolean {
  const normalizedType = type.toLowerCase()
  return (ALLOWED_METADATA_FIELD_TYPES as readonly string[]).includes(normalizedType)
}

/**
 * Calculates relevance score for metadata search result ranking
 * Boosts common metadata fields like System.State, System.AssignedTo, etc.
 */
function calculateMetadataRelevanceScore(field: ADOFieldDefinition, query: string): number {
  const lowerName = field.name.toLowerCase()
  const lowerRef = field.referenceName.toLowerCase()
  const lowerQuery = query.toLowerCase()

  let score = 0

  // Exact name match (highest priority)
  if (lowerName === lowerQuery) {
    score += 100
  }
  // Name starts with query
  else if (lowerName.startsWith(lowerQuery)) {
    score += 80
  }
  // Name contains query
  else if (lowerName.includes(lowerQuery)) {
    score += 60
  }

  // Reference name contains query (lower priority)
  if (lowerRef.includes(lowerQuery)) {
    score += 20
  }

  // Boost common metadata fields
  const commonMetadataFields = [
    'System.State',
    'System.AssignedTo',
    'System.WorkItemType',
    'System.AreaPath',
    'System.IterationPath',
    'System.Id',
    'System.CreatedDate',
    'System.ChangedDate',
    'System.Tags',
  ]
  if (commonMetadataFields.includes(field.referenceName)) {
    score += 15
  }

  // Boost System. fields
  if (field.referenceName.startsWith('System.')) {
    score += 10
  }
  if (field.referenceName.startsWith('Microsoft.VSTS.')) {
    score += 5
  }

  // Penalize read-only fields slightly
  if (field.readOnly) {
    score -= 5
  }

  return score
}

/**
 * Searches ADO fields with filtering for metadata-compatible types
 *
 * - Filters by allowed metadata types (integer, string, treePath, dateTime, identity, boolean, double)
 * - Returns max 15 results sorted by relevance
 * - Marks fields that are allowed for metadata
 *
 * @param config - ADO configuration
 * @param query - Search query (minimum 3 characters recommended)
 * @returns Filtered and sorted search results
 */
export async function searchAdoMetadataFields(
  config: ADOConfig,
  query: string
): Promise<MetadataFieldSearchResult[]> {
  const allFields = await fetchAdoFields(config)

  const normalizedQuery = query.toLowerCase().trim()

  // Filter fields that match the query
  const matchingFields = allFields.filter((field) => {
    const matchesName = field.name.toLowerCase().includes(normalizedQuery)
    const matchesRef = field.referenceName.toLowerCase().includes(normalizedQuery)
    return matchesName || matchesRef
  })

  // Map to search results with relevance scores
  const results: (MetadataFieldSearchResult & { score: number })[] = matchingFields.map((field) => ({
    referenceName: field.referenceName,
    name: field.name,
    type: field.type,
    isAllowedForMetadata: isAllowedMetadataType(field.type),
    description: field.description,
    score: calculateMetadataRelevanceScore(field, normalizedQuery),
  }))

  // Sort by: allowed types first, then by relevance score
  results.sort((a, b) => {
    // Allowed types come first
    if (a.isAllowedForMetadata && !b.isAllowedForMetadata) return -1
    if (!a.isAllowedForMetadata && b.isAllowedForMetadata) return 1

    // Then sort by relevance score
    return b.score - a.score
  })

  // Return only allowed fields, limited to max results
  return results
    .filter((r) => r.isAllowedForMetadata)
    .slice(0, MAX_METADATA_SEARCH_RESULTS)
    .map(({ score, ...result }) => result) // Remove score from final result
}

/**
 * Fetches all metadata-compatible fields from Azure DevOps
 * Useful for displaying all available options without search
 *
 * @param config - ADO configuration
 * @returns Array of fields that can be used for metadata
 */
export async function fetchAllowedMetadataFields(config: ADOConfig): Promise<MetadataFieldSearchResult[]> {
  const allFields = await fetchAdoFields(config)

  return allFields
    .filter((field) => isAllowedMetadataType(field.type))
    .map((field) => ({
      referenceName: field.referenceName,
      name: field.name,
      type: field.type,
      isAllowedForMetadata: true,
      description: field.description,
    }))
    .sort((a, b) => {
      // Sort by common fields first, then alphabetically
      const aIsSystem = a.referenceName.startsWith('System.')
      const bIsSystem = b.referenceName.startsWith('System.')
      if (aIsSystem && !bIsSystem) return -1
      if (!aIsSystem && bIsSystem) return 1
      return a.name.localeCompare(b.name)
    })
}
