import TurndownService from 'turndown'

type Field = 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA'

export interface ADOConfig {
  organization: string
  project: string
  team?: string
  patToken: string
}

export interface ADOWorkItem {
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

export interface ADOWorkItemBatch {
  count: number
  value: ADOWorkItem[]
}

interface WorkItemReference {
  id: number
  url: string
}

/**
 * Fetches work items from Azure DevOps backlog
 */
export async function fetchWorkItemsFromADO(config: ADOConfig): Promise<ADOWorkItem[]> {
  const { organization, project, patToken } = config
  const auth = Buffer.from(`:${patToken}`).toString('base64')

  try {
    // Step 1: Query for work items (using WIQL - Work Item Query Language)
    // This gets active User Stories (excluding New, Closed, Removed states)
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
            WHERE [System.TeamProject] = '${project}'
              AND [System.WorkItemType] = 'User Story'
              AND [System.State] NOT IN ('New', 'Closed', 'Removed')
            ORDER BY [System.ChangedDate] DESC
          `,
        }),
      }
    )

    if (!queryResponse.ok) {
      throw new Error(`Failed to query work items: ${queryResponse.statusText}`)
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
 * Transforms an ADO work item into our Candidate format
 */
export function transformADOWorkItem(workItem: ADOWorkItem) {
  const fields = workItem.fields

  // Determine which field to review (priority: acceptance criteria > description > title)
  let field: Field = 'TITLE'
  if (fields['Microsoft.VSTS.Common.AcceptanceCriteria']) {
    field = 'ACCEPTANCE_CRITERIA'
  } else if (fields['System.Description']) {
    field = 'DESCRIPTION'
  }

  return {
    slug: `ado-${workItem.id}`,
    adoWorkItemId: workItem.id.toString(),
    field,
    title: fields['System.Title'] || 'Untitled',
    description: htmlToMarkdown(fields['System.Description'] || ''),
    acceptanceCriteria: htmlToMarkdown(fields['Microsoft.VSTS.Common.AcceptanceCriteria'] || ''),
    context: {
      workItemId: workItem.id.toString(),
      workItemType: fields['System.WorkItemType'],
      state: fields['System.State'],
      areaPath: fields['System.AreaPath'],
      assignedTo: fields['System.AssignedTo']?.displayName,
      iterationPath: fields['System.IterationPath'],
      changedDate: fields['System.ChangedDate'],
      createdDate: fields['System.CreatedDate'],
      tags: fields['System.Tags'],
    },
    isSuggestion: false,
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

