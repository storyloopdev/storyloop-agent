/**
 * Candidate Enrichment Service
 *
 * Enriches candidates with live data from Azure DevOps.
 * Used in the reverse proxy model where we store only pointers
 * (ado_work_item_id, dynamic_field_id) and fetch actual content on demand.
 */

import { getAdoConfiguration, getReviewFieldsConfig, getMetadataFieldsConfig } from '@/lib/db/queries/settings'
import { decrypt } from '../crypto/encryption'
import { extractFieldContentAsMarkdown, extractFieldValue, type ADOConfig, type ADOWorkItem } from '../ado-client'
import { getFieldConfig, type ReviewFieldConfig } from '../review-fields'
import type { MetadataFieldConfig } from '../metadata-fields'
import type { ReviewCandidate, CandidateContext } from '../types'

/**
 * Fetches a single work item from Azure DevOps with specified fields
 */
async function fetchWorkItemWithFields(
  config: ADOConfig,
  workItemId: string,
  fields: string[]
): Promise<ADOWorkItem | null> {
  const { organization, project, patToken } = config
  const auth = Buffer.from(`:${patToken}`).toString('base64')

  try {
    const response = await fetch(
      `https://dev.azure.com/${organization}/${project}/_apis/wit/workitems/${workItemId}?fields=${fields.join(',')}&api-version=7.1`,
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
      if (response.status === 404) {
        console.error(`Work item ${workItemId} not found in Azure DevOps`)
        return null
      }
      throw new Error(`Failed to fetch work item ${workItemId}: ${response.statusText}`)
    }

    return await response.json()
  } catch (error) {
    console.error(`Error fetching work item ${workItemId} from ADO:`, error)
    throw error
  }
}

/**
 * Builds the list of fields to fetch from ADO
 */
function buildFieldsToFetch(
  reviewFieldConfig: ReviewFieldConfig | null,
  metadataFields: MetadataFieldConfig[]
): string[] {
  const fields = new Set<string>([
    'System.Id',
    'System.Title',
  ])

  // Add the review field
  if (reviewFieldConfig) {
    fields.add(reviewFieldConfig.adoReferenceName)
  }

  // Add metadata fields
  for (const field of metadataFields) {
    fields.add(field.adoReferenceName)
  }

  return Array.from(fields)
}

/**
 * Extracts metadata context from a work item based on configured fields
 */
function extractMetadataContext(
  workItem: ADOWorkItem,
  metadataFields: MetadataFieldConfig[]
): CandidateContext {
  const context: CandidateContext = {}

  for (const field of metadataFields) {
    const value = workItem.fields[field.adoReferenceName]
    if (value !== undefined && value !== null) {
      context[field.adoReferenceName] = value
    }
  }

  return context
}

export type EnrichmentResult = {
  success: true
  candidate: ReviewCandidate
} | {
  success: false
  error: string
  candidate: ReviewCandidate // Return original candidate on failure
}

/**
 * Enriches a candidate with live data from Azure DevOps
 *
 * This is the core function for the reverse proxy model where we don't
 * store field content in the database. Instead, we fetch it on demand
 * from Azure DevOps using the stored work item ID and field configuration.
 *
 * @param candidate - The candidate to enrich (from database)
 * @param workspaceId - The workspace ID for fetching ADO config
 * @returns Enriched candidate with activeFieldValue, title, and context populated
 */
export async function enrichCandidateWithAdoData(
  candidate: ReviewCandidate,
  workspaceId: string
): Promise<EnrichmentResult> {
  // 1. Get ADO configuration
  const adoConfig = await getAdoConfiguration(workspaceId)
  if (!adoConfig) {
    return {
      success: false,
      error: 'Azure DevOps not configured',
      candidate,
    }
  }

  // 2. Validate candidate has required data
  if (!candidate.adoWorkItemId) {
    return {
      success: false,
      error: 'Candidate has no ADO work item ID',
      candidate,
    }
  }

  // 3. Get review field config for this candidate's dynamic field
  const reviewFields = await getReviewFieldsConfig(workspaceId)
  const fieldConfig = candidate.dynamicFieldId
    ? getFieldConfig(candidate.dynamicFieldId, reviewFields)
    : null

  // 4. Get metadata field config for context panel
  const metadataFields = await getMetadataFieldsConfig(workspaceId)

  // 5. Build list of fields to fetch
  const fieldsToFetch = buildFieldsToFetch(fieldConfig, metadataFields)

  // 6. Decrypt PAT token
  const decryptedPatToken = decrypt(adoConfig.patToken)

  // 7. Fetch work item from ADO
  const workItem = await fetchWorkItemWithFields(
    {
      organization: adoConfig.organization,
      project: adoConfig.project,
      patToken: decryptedPatToken,
    },
    candidate.adoWorkItemId,
    fieldsToFetch
  )

  if (!workItem) {
    return {
      success: false,
      error: `Work item ${candidate.adoWorkItemId} not found`,
      candidate,
    }
  }

  // 8. Extract title
  const title = extractFieldValue(workItem, 'System.Title') || candidate.title

  // 9. Extract field content for review
  let liveFieldContent = ''
  if (fieldConfig) {
    liveFieldContent = extractFieldContentAsMarkdown(
      workItem,
      fieldConfig.adoReferenceName,
      fieldConfig.type
    )
  }

  // 10. Use live content if available, otherwise fall back to stored content
  // This handles cases where ADO field was cleared after sync - we still serve the stored value
  const fieldContent = liveFieldContent.trim() ? liveFieldContent : candidate.fieldContent
  const activeFieldValue = liveFieldContent.trim() ? liveFieldContent : candidate.activeFieldValue

  // 11. Extract metadata for context panel
  const context = extractMetadataContext(workItem, metadataFields)

  // 12. Return enriched candidate
  return {
    success: true,
    candidate: {
      ...candidate,
      title,
      fieldContent,
      activeFieldValue,
      context,
    },
  }
}
