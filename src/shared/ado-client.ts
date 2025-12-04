import TurndownService from 'turndown'
import { HttpError } from './errors/http'
import type { ReviewFieldConfig } from './review-fields'
import type { ScopeRule } from './scope-config'
import type { WorkItemTypeRule } from './work-item-type-config'

export interface ADOConfig {
  organization: string
  project: string
  team?: string
  patToken: string
}

export interface ADOWorkItem {
  id: number
  fields: Record<string, unknown> & {
    'System.Id': number
    'System.Title': string
    'System.Description'?: string
    'Microsoft.VSTS.Common.AcceptanceCriteria'?: string
    'System.WorkItemType': string
    'System.State': string
    'System.AreaPath'?: string
    'System.AssignedTo'?: {
      displayName: string
    }
    'System.IterationPath'?: string
    'System.ChangedDate'?: string
    'System.CreatedDate'?: string
    'System.Tags'?: string
  }
}

/** Base metadata fields always fetched from ADO */
const BASE_METADATA_FIELDS = [
  'System.Id',
  'System.Title',
  'System.WorkItemType',
  'System.State',
  'System.AreaPath',
  'System.AssignedTo',
  'System.IterationPath',
  'System.ChangedDate',
  'System.CreatedDate',
  'System.Tags',
]

export interface ADOWorkItemBatch {
  count: number
  value: ADOWorkItem[]
}

interface WorkItemReference {
  id: number
  url: string
}

/**
 * Builds the list of fields to fetch from ADO
 * Combines base metadata fields with configured review fields
 */
export function buildFieldList(reviewFields: ReviewFieldConfig[]): string[] {
  const fields = new Set<string>(BASE_METADATA_FIELDS)

  // Add configured review fields
  for (const field of reviewFields) {
    fields.add(field.adoReferenceName)
  }

  return Array.from(fields)
}

/**
 * Extracts a field value from an ADO work item
 * Handles different field types (string, object with displayName, etc.)
 */
export function extractFieldValue(
  workItem: ADOWorkItem,
  adoReferenceName: string
): string | null {
  const value = workItem.fields[adoReferenceName]

  if (value === undefined || value === null) {
    return null
  }

  // Handle identity fields (e.g., System.AssignedTo)
  if (typeof value === 'object' && 'displayName' in (value as object)) {
    return (value as { displayName: string }).displayName
  }

  // Handle all other types as strings
  return String(value)
}

/**
 * Options for fetching work items from Azure DevOps
 */
export interface FetchWorkItemsOptions {
  /** Configured review fields to fetch */
  reviewFields?: ReviewFieldConfig[]
  /** Scope rules to filter by area path */
  scopeRules?: ScopeRule[]
  /** Work item type rules to filter by type */
  workItemTypeRules?: WorkItemTypeRule[]
}

/**
 * Validates WIQL string values to prevent injection
 * WIQL doesn't support parameterized queries, so we must whitelist allowed characters
 *
 * @param value - The value to validate
 * @param fieldName - The field name for error messages
 * @param maxLength - Maximum allowed length
 * @throws Error if validation fails
 */
function validateWiqlValue(value: string, fieldName: string, maxLength: number = 500): void {
  if (!value || value.trim().length === 0) {
    throw new Error(`${fieldName} cannot be empty`)
  }

  if (value.length > maxLength) {
    throw new Error(`${fieldName} exceeds maximum length of ${maxLength}`)
  }

  // Allow: alphanumeric, spaces, backslashes, hyphens, underscores, periods, forward slashes
  // These are safe characters for ADO area paths, project names, and work item types
  const safePattern = /^[\w\s\\/.-]+$/
  if (!safePattern.test(value)) {
    throw new Error(
      `${fieldName} contains invalid characters. Only alphanumeric, spaces, and /-_.\\  are allowed`
    )
  }
}

/**
 * Builds the WIQL work item type clause for filtering by type
 * Defaults to 'User Story' for backwards compatibility
 */
function buildWorkItemTypeClause(workItemTypeRules?: WorkItemTypeRule[]): string {
  // Default to User Story for backwards compatibility
  if (!workItemTypeRules || workItemTypeRules.length === 0) {
    return `[System.WorkItemType] = 'User Story'`
  }

  // Single type - use simple equals
  if (workItemTypeRules.length === 1) {
    validateWiqlValue(workItemTypeRules[0].name, 'Work item type', 100)
    const escapedName = workItemTypeRules[0].name.replace(/'/g, "''")
    return `[System.WorkItemType] = '${escapedName}'`
  }

  // Multiple types - use IN clause
  const escapedNames = workItemTypeRules.map((rule) => {
    validateWiqlValue(rule.name, 'Work item type', 100)
    const escapedName = rule.name.replace(/'/g, "''")
    return `'${escapedName}'`
  })

  return `[System.WorkItemType] IN (${escapedNames.join(', ')})`
}

/**
 * Builds the WIQL scope clause for filtering by area paths
 * Multiple rules are OR'd together
 */
function buildScopeClause(scopeRules?: ScopeRule[]): string {
  if (!scopeRules || scopeRules.length === 0) {
    return ''
  }

  const conditions = scopeRules.map((rule) => {
    // Validate path to prevent injection
    validateWiqlValue(rule.path, 'Area path', 500)
    // Escape single quotes in path
    const escapedPath = rule.path.replace(/'/g, "''")
    if (rule.operator === 'EQUALS') {
      return `[System.AreaPath] = '${escapedPath}'`
    } else {
      // UNDER operator
      return `[System.AreaPath] UNDER '${escapedPath}'`
    }
  })

  // Wrap in AND with OR for multiple conditions
  if (conditions.length === 1) {
    return `AND ${conditions[0]}`
  }

  return `AND (${conditions.join(' OR ')})`
}

/**
 * Fetches work items from Azure DevOps backlog
 *
 * @param config - ADO configuration
 * @param options - Fetch options including review fields and scope path
 */
export async function fetchWorkItemsFromADO(
  config: ADOConfig,
  options: FetchWorkItemsOptions = {}
): Promise<ADOWorkItem[]> {
  const { organization, project, patToken } = config
  const { reviewFields, scopeRules, workItemTypeRules } = options
  const auth = Buffer.from(`:${patToken}`).toString('base64')
  const fieldsToFetch = buildFieldList(reviewFields ?? [])

  try {
    // Validate project name to prevent injection
    validateWiqlValue(project, 'Project name', 200)

    // Step 1: Query for work items (using WIQL - Work Item Query Language)
    // Filter by configured work item types (defaults to User Story)
    // If scope rules are provided, filter by area path(s) with appropriate operator
    const workItemTypeClause = buildWorkItemTypeClause(workItemTypeRules)
    const scopeClause = buildScopeClause(scopeRules)

    // Escape single quotes in project name
    const escapedProject = project.replace(/'/g, "''")

    const queryResponse = await fetch(
      `https://dev.azure.com/${organization}/${project}/_apis/wit/wiql?api-version=7.1`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-TFS-FedAuthRedirect': 'Suppress',
        },
        body: JSON.stringify({
          query: `
            SELECT [System.Id]
            FROM WorkItems
            WHERE [System.TeamProject] = '${escapedProject}'
              AND ${workItemTypeClause}
              AND [System.State] NOT IN ('New', 'Closed', 'Removed')
              ${scopeClause}
            ORDER BY [System.ChangedDate] DESC
          `,
        }),
      }
    )

    if (!queryResponse.ok) {
      throw new HttpError(
        queryResponse.status,
        `Failed to query work items: ${queryResponse.statusText}`,
        queryResponse.headers
      )
    }

    const queryResult = await queryResponse.json()
    const workItemRefs: WorkItemReference[] = queryResult.workItems || []

    if (workItemRefs.length === 0) {
      console.log('No work items found in backlog')
      return []
    }

    // Extract IDs
    const workItemIds = workItemRefs.map((ref) => ref.id)
    console.log(`Found ${workItemIds.length} work items, fetching details...`)

    // Step 2: Fetch full work item details in batches
    const batchSize = 200
    const allWorkItems: ADOWorkItem[] = []

    for (let i = 0; i < workItemIds.length; i += batchSize) {
      const batchIds = workItemIds.slice(i, i + batchSize)

      const batchResponse = await fetch(
        `https://dev.azure.com/${organization}/${project}/_apis/wit/workitemsbatch?api-version=7.1`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-TFS-FedAuthRedirect': 'Suppress',
          },
          body: JSON.stringify({
            ids: batchIds,
            fields: fieldsToFetch,
          }),
        }
      )

      if (!batchResponse.ok) {
        console.error(`Failed to fetch batch ${i / batchSize + 1}: ${batchResponse.statusText}`)
        continue
      }

      const batchResult: ADOWorkItemBatch = await batchResponse.json()
      allWorkItems.push(...batchResult.value)

      console.log(`Fetched batch ${i / batchSize + 1}: ${batchResult.count} items`)
    }

    return allWorkItems
  } catch (error) {
    console.error('Error fetching work items from ADO:', error)
    throw error
  }
}

/**
 * Extracts and converts a field value to markdown
 * Used for dynamic review fields
 */
export function extractFieldContentAsMarkdown(
  workItem: ADOWorkItem,
  adoReferenceName: string,
  fieldType: string
): string {
  const rawValue = extractFieldValue(workItem, adoReferenceName)

  if (!rawValue) {
    return ''
  }

  // HTML fields need conversion to markdown
  if (fieldType === 'html') {
    return htmlToMarkdown(rawValue)
  }

  // String and plainText fields can be used directly
  return rawValue.trim()
}

/**
 * Extracts context metadata from a work item
 */
export function extractWorkItemContext(workItem: ADOWorkItem): Record<string, unknown> {
  const fields = workItem.fields

  return {
    workItemId: workItem.id.toString(),
    workItemType: fields['System.WorkItemType'],
    state: fields['System.State'],
    areaPath: fields['System.AreaPath'],
    assignedTo: fields['System.AssignedTo']?.displayName,
    iterationPath: fields['System.IterationPath'],
    changedDate: fields['System.ChangedDate'],
    createdDate: fields['System.CreatedDate'],
    tags: fields['System.Tags'],
  }
}

/**
 * Converts HTML from Azure DevOps to Markdown
 * ADO stores descriptions and acceptance criteria as HTML
 */
const turndownService = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
})

// Remove style and script tags completely (don't convert to text)
// Confluence and other tools embed CSS in <style> tags within HTML content
turndownService.addRule('removeStyleAndScript', {
  filter: ['style', 'script'],
  replacement: () => '',
})

function htmlToMarkdown(html: string): string {
  if (!html) return ''

  try {
    return turndownService.turndown(html).trim()
  } catch (error) {
    console.error('Error converting HTML to Markdown:', error)
    // Fallback to plain text if conversion fails
    return html.replace(/<[^>]+>/g, '').trim()
  }
}

