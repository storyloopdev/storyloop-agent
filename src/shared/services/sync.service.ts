import {
  fetchWorkItemsFromADO,
  extractFieldContentAsMarkdown,
  extractWorkItemContext,
} from '../ado-client'
import { decrypt } from '../crypto/encryption'
import {
  findCandidateByAdoIdAndDynamicField,
  createCandidate,
  updateCandidate,
} from '@/lib/db/queries/candidates'
import {
  getAdoConfiguration,
  getReviewFieldsConfig,
  updateLastSync,
  markSetupComplete,
  isSetupComplete,
} from '@/lib/db/queries/settings'
import {
  startSyncRun,
  completeSyncRun,
  failSyncRun,
  getLatestSyncRun,
  listRecentSyncRuns,
} from '@/lib/db/queries/sync-runs'
import {
  DEFAULT_METADATA_FIELDS,
  type MetadataFieldId,
  isMetadataFieldId,
} from '../metadata'
import { serviceHealthService } from './service-health.service'
import { classifyError } from '../resilience/error-classifier'
import { getHttpStatus } from '../errors/http'
import { disableWorkerWithReason } from '@/lib/db/queries/agent-configs'
import type { ReviewFieldConfig } from '../review-fields'

export interface SyncResult {
  success: boolean
  error?: string
  imported?: number
  updated?: number
  skipped?: number
  fetched?: number
  scope?: string
  runId?: string
  /** True if the fetcher worker was disabled due to a permanent error */
  workerDisabled?: boolean
  /** True if the circuit breaker prevented the request */
  circuitOpen?: boolean
}

const SYNC_SCOPE_DESCRIPTION = "User Story · states ≠ New/Closed/Removed"

export class SyncService {
  async fetchFromADO(workspaceId: string): Promise<SyncResult> {
    let runId: string | null = null

    try {
      // Check circuit breaker state before proceeding
      const healthCheck = await serviceHealthService.canExecute(workspaceId, 'azure_devops')
      if (!healthCheck.allowed) {
        return {
          success: false,
          error: healthCheck.reason || 'Service temporarily unavailable',
          circuitOpen: true,
          scope: SYNC_SCOPE_DESCRIPTION,
        }
      }

      const config = await getAdoConfiguration(workspaceId)
      if (!config || !config.id) {
        return { success: false, error: 'Azure DevOps not configured' }
      }

      // Get configured review fields - required for sync
      const reviewFields = await getReviewFieldsConfig(workspaceId)
      if (reviewFields.length === 0) {
        return { success: false, error: 'No review fields configured' }
      }

      const patToken = decrypt(config.patToken)

      const run = await startSyncRun(workspaceId, SYNC_SCOPE_DESCRIPTION)
      runId = run.id

      // Fetch work items with configured review fields
      const workItems = await fetchWorkItemsFromADO(
        {
          organization: config.organization,
          project: config.project,
          team: config.team || undefined,
          patToken,
        },
        reviewFields
      )

      // Record successful API call
      await serviceHealthService.recordSuccess(workspaceId, 'azure_devops')

      const metadataFields = resolveMetadataFields(config.metadata_fields ?? [])

      let imported = 0
      let updated = 0
      let skipped = 0

      // Process each work item - create one candidate per configured field
      for (const workItem of workItems) {
        const context = extractWorkItemContext(workItem)
        const filteredContext = pickMetadataContext(context, metadataFields)
        const title = workItem.fields['System.Title'] || 'Untitled'

        for (const fieldConfig of reviewFields) {
          try {
            const fieldContent = extractFieldContentAsMarkdown(
              workItem,
              fieldConfig.adoReferenceName,
              fieldConfig.type
            )

            // Skip empty fields
            if (!fieldContent.trim()) {
              continue
            }

            const slug = `ado-${workItem.id}-${fieldConfig.id}`

            const existing = await findCandidateByAdoIdAndDynamicField(
              workItem.id,
              fieldConfig.id,
              workspaceId
            )

            if (existing) {
              // Check if content has changed (use type assertion for dynamic field columns)
              const existingFieldContent = (existing as any).field_content as string | undefined
              const hasChanges = existingFieldContent !== fieldContent

              if (hasChanges) {
                await updateCandidate(existing.id, {
                  title,
                  field_content: fieldContent,
                  field_label: fieldConfig.label,
                  context: filteredContext,
                  status: existing.status === 'NEEDS_REVISION' ? 'PENDING' : existing.status,
                } as any, workspaceId)
                updated++
              } else {
                skipped++
              }
            } else {
              // Create new candidate for this field
              await createCandidate({
                slug,
                title,
                field: 'TITLE', // Required by DB schema, but we use dynamic_field_id
                dynamic_field_id: fieldConfig.id,
                field_content: fieldContent,
                field_label: fieldConfig.label,
                context: filteredContext,
                ado_work_item_id: String(workItem.id),
                status: 'PENDING',
                kind: 'ADO_WORK_ITEM',
              } as any, workspaceId)
              imported++
            }
          } catch (error) {
            console.error(`Failed to process field ${fieldConfig.id} for work item ${workItem.id}:`, error)
          }
        }
      }

      await updateLastSync(workspaceId, workItems.length)

      const setupComplete = await isSetupComplete(workspaceId)
      if (!setupComplete) {
        await markSetupComplete(workspaceId)
      }

      if (runId) {
        await completeSyncRun(runId, {
          fetched: workItems.length,
          imported,
          updated,
          skipped,
        })
      }

      return {
        success: true,
        imported,
        updated,
        skipped,
        fetched: workItems.length,
        scope: SYNC_SCOPE_DESCRIPTION,
        runId: runId || undefined,
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sync failed unexpectedly'
      console.error('Sync error:', error)

      // Classify the error and record it for circuit breaker tracking
      const httpStatus = getHttpStatus(error)
      const classified = classifyError(error, httpStatus)
      const failureResult = await serviceHealthService.recordFailure(
        workspaceId,
        'azure_devops',
        classified
      )

      // Auto-disable affected workers on permanent errors (401, 403, 404)
      if (failureResult.workerDisabled && failureResult.disabledWorkers) {
        for (const workerType of failureResult.disabledWorkers) {
          try {
            await disableWorkerWithReason(
              workspaceId,
              workerType,
              failureResult.disableReason || classified.message,
              'system'
            )
            console.log(`Auto-disabled ${workerType} worker for workspace ${workspaceId}: ${failureResult.disableReason}`)
          } catch (disableError) {
            console.error(`Failed to disable ${workerType} worker:`, disableError)
          }
        }
      }

      if (runId) {
        try {
          await failSyncRun(runId, message)
        } catch (failError) {
          console.error('Failed to record sync failure:', failError)
        }
      }

      return {
        success: false,
        error: classified.message,
        runId: runId ?? undefined,
        scope: SYNC_SCOPE_DESCRIPTION,
        workerDisabled: failureResult.workerDisabled,
      }
    }
  }

  async getLastSyncInfo(workspaceId: string) {
    const config = await getAdoConfiguration(workspaceId)
    if (!config) {
      return null
    }

    const latest = await getLatestSyncRun(workspaceId)

    return {
      lastSyncAt: latest?.finished_at ?? config.lastSync ?? null,
      lastSyncItemCount: latest?.fetched ?? config.itemCount ?? 0,
      scope: SYNC_SCOPE_DESCRIPTION,
      status: latest?.status ?? null,
    }
  }

  async getRecentRuns(workspaceId: string, limit = 8) {
    const config = await getAdoConfiguration(workspaceId)
    if (!config) {
      return []
    }

    const runs = await listRecentSyncRuns(workspaceId, limit)

    return runs.map((run) => ({
      id: run.id,
      status: run.status,
      scope: SYNC_SCOPE_DESCRIPTION,
      fetched: run.fetched,
      imported: run.imported,
      updated: run.updated,
      skipped: run.skipped,
      error: run.error,
      startedAt: run.started_at,
      finishedAt: run.finished_at,
      durationMs: run.duration_ms,
    }))
  }
}

export const syncService = new SyncService()

function pickMetadataContext(
  context: Record<string, unknown> | undefined,
  fields: MetadataFieldId[],
): Record<string, string> {
  const entries = fields
    .map((field) => {
      const normalized = normalizeMetadataValue(field, context?.[field])
      return normalized ? [field, normalized] : null
    })
    .filter(Boolean) as [string, string][]

  return Object.fromEntries(entries)
}

function normalizeMetadataValue(field: MetadataFieldId, value: unknown): string | undefined {
  if (value === null || value === undefined) {
    return undefined
  }

  switch (field) {
    case 'tags': {
      if (typeof value !== 'string') return undefined
      const tags = value
        .split(';')
        .map((tag) => tag.trim())
        .filter(Boolean)
      return tags.join(', ')
    }
    case 'changedDate':
    case 'createdDate': {
      const date = new Date(String(value))
      if (Number.isNaN(date.getTime())) return undefined
      return date.toISOString()
    }
    default:
      return String(value)
  }
}

function resolveMetadataFields(selected?: string[] | null): MetadataFieldId[] {
  const filtered = selected?.filter(isMetadataFieldId) as MetadataFieldId[] | undefined
  if (filtered && filtered.length > 0) {
    return filtered
  }
  return DEFAULT_METADATA_FIELDS
}
