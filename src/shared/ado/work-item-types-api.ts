/**
 * Azure DevOps Work Item Types API
 *
 * Provides work item type discovery functionality for configuration.
 * Queries the Azure DevOps Work Item Types API to get available types.
 */

import type { ADOConfig } from '../ado-client'
import type { WorkItemTypeInfo } from '../work-item-type-config'

// ============================================================================
// TYPES
// ============================================================================

interface WorkItemTypeRaw {
  name: string
  referenceName: string
  description?: string
  color?: string
  icon?: {
    id: string
    url: string
  }
  isDisabled?: boolean
}

interface WorkItemTypesResponse {
  count: number
  value: WorkItemTypeRaw[]
}

// ============================================================================
// API FUNCTIONS
// ============================================================================

/**
 * Fetches available work item types from Azure DevOps
 *
 * API: GET https://dev.azure.com/{org}/{project}/_apis/wit/workitemtypes?api-version=7.1
 *
 * @param config - ADO configuration with organization, project, and PAT token
 * @returns Array of work item type information
 */
export async function fetchWorkItemTypes(config: ADOConfig): Promise<WorkItemTypeInfo[]> {
  const { organization, project, patToken } = config
  const auth = Buffer.from(`:${patToken}`).toString('base64')

  try {
    const response = await fetch(
      `https://dev.azure.com/${organization}/${project}/_apis/wit/workitemtypes?api-version=7.1`,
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
        throw new Error('Invalid PAT token or insufficient permissions to access work item types')
      }
      if (response.status === 404) {
        throw new Error('Project not found in Azure DevOps')
      }
      throw new Error(`Failed to fetch work item types: ${response.statusText}`)
    }

    const result: WorkItemTypesResponse = await response.json()

    // Transform to WorkItemTypeInfo, filtering out disabled types
    return result.value
      .filter((type) => !type.isDisabled)
      .map((type) => ({
        name: type.name,
        referenceName: type.referenceName,
        description: type.description,
        color: type.color,
        icon: type.icon,
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
  } catch (error) {
    console.error('Error fetching work item types from Azure DevOps:', error)
    throw error
  }
}

/**
 * Fetches available work item types and filters by common/relevant types
 * Prioritizes common types like User Story, Bug, Task at the top
 *
 * @param config - ADO configuration
 * @returns Sorted array of work item types with common types first
 */
export async function fetchWorkItemTypesSorted(config: ADOConfig): Promise<WorkItemTypeInfo[]> {
  const allTypes = await fetchWorkItemTypes(config)

  // Common types to prioritize (in order)
  const priorityTypes = [
    'User Story',
    'Product Backlog Item',
    'Bug',
    'Task',
    'Feature',
    'Epic',
    'Issue',
    'Impediment',
  ]

  // Separate priority types and others
  const priorityItems: WorkItemTypeInfo[] = []
  const otherItems: WorkItemTypeInfo[] = []

  for (const type of allTypes) {
    const priorityIndex = priorityTypes.indexOf(type.name)
    if (priorityIndex >= 0) {
      priorityItems[priorityIndex] = type
    } else {
      otherItems.push(type)
    }
  }

  // Filter out undefined slots and combine
  return [...priorityItems.filter(Boolean), ...otherItems]
}
