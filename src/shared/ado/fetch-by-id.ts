import TurndownService from 'turndown'
import type { ADOConfig } from '../ado-client'

export interface ADOWorkItemData {
  title: string
  description: string
  acceptanceCriteria: string
  metadata: {
    workItemId: string
    workItemType: string
    state: string
    areaPath?: string
    assignedTo?: string
    iterationPath?: string
    changedDate?: string
    createdDate?: string
    tags?: string
  }
}

interface ADOWorkItemResponse {
  id: number
  fields: {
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

/**
 * Converts HTML from Azure DevOps to Markdown
 * ADO stores descriptions and acceptance criteria as HTML
 */
const turndownService = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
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

/**
 * Fetches a single work item by ID from Azure DevOps
 * This is the core service for on-demand data fetching in the reductive API model
 *
 * @param config - ADO configuration (org, project, PAT token)
 * @param workItemId - The ADO work item ID to fetch
 * @param fields - Optional array of field names to fetch (defaults to all standard fields)
 * @returns Work item data with text fields and metadata
 */
export async function fetchWorkItemById(
  config: ADOConfig,
  workItemId: string,
  fields?: string[]
): Promise<ADOWorkItemData> {
  const { organization, project, patToken } = config
  const auth = Buffer.from(`:${patToken}`).toString('base64')

  const fieldsToFetch = fields || [
    'System.Id',
    'System.Title',
    'System.Description',
    'Microsoft.VSTS.Common.AcceptanceCriteria',
    'System.WorkItemType',
    'System.State',
    'System.AreaPath',
    'System.AssignedTo',
    'System.IterationPath',
    'System.ChangedDate',
    'System.CreatedDate',
    'System.Tags',
  ]

  try {
    const response = await fetch(
      `https://dev.azure.com/${organization}/${project}/_apis/wit/workitems/${workItemId}?fields=${fieldsToFetch.join(',')}&api-version=7.1`,
      {
        method: 'GET',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
      }
    )

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error(`Work item ${workItemId} not found in Azure DevOps`)
      }
      throw new Error(`Failed to fetch work item ${workItemId}: ${response.statusText}`)
    }

    const workItem: ADOWorkItemResponse = await response.json()
    const f = workItem.fields

    return {
      title: f['System.Title'] || 'Untitled',
      description: htmlToMarkdown(f['System.Description'] || ''),
      acceptanceCriteria: htmlToMarkdown(f['Microsoft.VSTS.Common.AcceptanceCriteria'] || ''),
      metadata: {
        workItemId: workItem.id.toString(),
        workItemType: f['System.WorkItemType'],
        state: f['System.State'],
        areaPath: f['System.AreaPath'],
        assignedTo: f['System.AssignedTo']?.displayName,
        iterationPath: f['System.IterationPath'],
        changedDate: f['System.ChangedDate'],
        createdDate: f['System.CreatedDate'],
        tags: f['System.Tags'],
      },
    }
  } catch (error) {
    console.error(`Error fetching work item ${workItemId} from ADO:`, error)
    throw error
  }
}

/**
 * Fetches multiple work items by IDs from Azure DevOps (batch operation)
 * More efficient than calling fetchWorkItemById multiple times
 *
 * @param config - ADO configuration
 * @param workItemIds - Array of work item IDs to fetch
 * @returns Map of work item ID to work item data
 */
export async function fetchWorkItemsByIds(
  config: ADOConfig,
  workItemIds: string[]
): Promise<Map<string, ADOWorkItemData>> {
  const { organization, project, patToken } = config
  const auth = Buffer.from(`:${patToken}`).toString('base64')

  const result = new Map<string, ADOWorkItemData>()

  if (workItemIds.length === 0) {
    return result
  }

  try {
    const response = await fetch(
      `https://dev.azure.com/${organization}/${project}/_apis/wit/workitemsbatch?api-version=7.1`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ids: workItemIds.map(id => parseInt(id, 10)),
          fields: [
            'System.Id',
            'System.Title',
            'System.Description',
            'Microsoft.VSTS.Common.AcceptanceCriteria',
            'System.WorkItemType',
            'System.State',
            'System.AreaPath',
            'System.AssignedTo',
            'System.IterationPath',
            'System.ChangedDate',
            'System.CreatedDate',
            'System.Tags',
          ],
        }),
      }
    )

    if (!response.ok) {
      throw new Error(`Failed to fetch work items batch: ${response.statusText}`)
    }

    const batchResult = await response.json()
    const workItems: ADOWorkItemResponse[] = batchResult.value || []

    for (const workItem of workItems) {
      const f = workItem.fields
      result.set(workItem.id.toString(), {
        title: f['System.Title'] || 'Untitled',
        description: htmlToMarkdown(f['System.Description'] || ''),
        acceptanceCriteria: htmlToMarkdown(f['Microsoft.VSTS.Common.AcceptanceCriteria'] || ''),
        metadata: {
          workItemId: workItem.id.toString(),
          workItemType: f['System.WorkItemType'],
          state: f['System.State'],
          areaPath: f['System.AreaPath'],
          assignedTo: f['System.AssignedTo']?.displayName,
          iterationPath: f['System.IterationPath'],
          changedDate: f['System.ChangedDate'],
          createdDate: f['System.CreatedDate'],
          tags: f['System.Tags'],
        },
      })
    }

    return result
  } catch (error) {
    console.error('Error fetching work items batch from ADO:', error)
    throw error
  }
}
