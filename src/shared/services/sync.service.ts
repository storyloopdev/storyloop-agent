import {
  fetchWorkItemsFromADO,
  extractFieldContentAsMarkdown,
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
  getMetadataFieldsConfig,
  getScopeRulesConfig,
  getWorkItemTypeRulesConfig,
  updateLastSync,
  markSetupComplete,
  isSetupComplete,
} from '@/lib/db/queries/settings'
import type { ScopeRule } from '../scope-config'
import type { WorkItemTypeRule } from '../work-item-type-config'
import {
  startSyncRun,
  completeSyncRun,
  failSyncRun,
  getLatestSyncRun,
  listRecentSyncRuns,
} from '@/lib/db/queries/sync-runs'
import type { MetadataFieldConfig } from '../metadata-fields'
import { serviceHealthService } from './service-health.service'
import { classifyError } from '../resilience/error-classifier'
import { getHttpStatus } from '../errors/http'
import { disableWorkerWithReason, getFilterWorkerSettings } from '@/lib/db/queries/agent-configs'
import type { ReviewFieldConfig } from '../review-fields'
import { shouldExcludeCandidate } from '../exclusions'

export interface SyncResult {
  success: boolean
  error?: string
  imported?: number
  updated?: number
  skipped?: number
  excluded?: number
  fetched?: number
  scope?: string
  runId?: string
  /** True if the fetcher worker was disabled due to a permanent error */
  workerDisabled?: boolean
  /** True if the circuit breaker prevented the request */
  circuitOpen?: boolean
}

/**
 * Builds the sync scope description including work item types and area path rules
 */
function buildScopeDescription(
  workItemTypeRules: WorkItemTypeRule[],
  scopeRules: ScopeRule[]
): string {
  // Work item types - default to User Story if none configured
  const typeNames = workItemTypeRules.length > 0
    ? workItemTypeRules.map(r => r.name).join(', ')
    : 'User Story'

  const base = `${typeNames} · states ≠ New/Closed/Removed`

  if (scopeRules.length > 0) {
    const ruleDescriptions = scopeRules.map(r =>
      `${r.operator === 'EQUALS' ? '=' : '⊆'} ${r.path}`
    )
    return `${base} · area: ${ruleDescriptions.join(' OR ')}`
  }
  return base
}

export class SyncService {
  async fetchFromADO(workspaceId: string): Promise<SyncResult> {
    let runId: string | null = null
    let scopeDescription = buildScopeDescription([], [])

    try {
      // Check circuit breaker state before proceeding
      const healthCheck = await serviceHealthService.canExecute(workspaceId, 'azure_devops')
      if (!healthCheck.allowed) {
        return {
          success: false,
          error: healthCheck.reason || 'Service temporarily unavailable',
          circuitOpen: true,
          scope: scopeDescription,
        }
      }

      const config = await getAdoConfiguration(workspaceId)
      if (!config || !config.id) {
        return { success: false, error: 'Azure DevOps not configured' }
      }

      // Get configured work item type rules (defaults to User Story if empty)
      const workItemTypeRules = await getWorkItemTypeRulesConfig(workspaceId)

      // Get configured scope rules - required for sync
      const scopeRules = await getScopeRulesConfig(workspaceId)
      if (scopeRules.length === 0) {
        return { success: false, error: 'No scope (area path) configured' }
      }

      // Update scope description with actual rules
      scopeDescription = buildScopeDescription(workItemTypeRules, scopeRules)

      // Get configured review fields - required for sync
      const reviewFields = await getReviewFieldsConfig(workspaceId)
      if (reviewFields.length === 0) {
        return { success: false, error: 'No review fields configured' }
      }

      const patToken = decrypt(config.patToken)

      const run = await startSyncRun(workspaceId, scopeDescription)
      runId = run.id

      // Fetch work items with configured work item types, scope rules, and review fields
      const workItems = await fetchWorkItemsFromADO(
        {
          organization: config.organization,
          project: config.project,
          team: config.team || undefined,
          patToken,
        },
        {
          reviewFields,
          scopeRules,
          workItemTypeRules,
        }
      )

      // Record successful API call
      await serviceHealthService.recordSuccess(workspaceId, 'azure_devops')

      // Get configured metadata fields
      const metadataFields = await getMetadataFieldsConfig(workspaceId)

      // Get filter settings for exclusion rules
      const filterSettings = await getFilterWorkerSettings(workspaceId)
      const exclusionRules = filterSettings.enabled ? filterSettings.exclusion_rules : []

      let imported = 0
      let updated = 0
      let skipped = 0
      let excluded = 0

      // Process each work item - create one candidate per configured field
      for (const workItem of workItems) {
        // Extract context using configured metadata fields
        const filteredContext = extractMetadataContext(workItem.fields, metadataFields)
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

            // Check exclusion rules - skip if excluded
            if (exclusionRules.length > 0) {
              const { excluded: isExcluded } = shouldExcludeCandidate(
                exclusionRules,
                fieldConfig.id,
                fieldContent
              )
              if (isExcluded) {
                excluded++
                continue
              }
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
          excluded,
        })
      }

      return {
        success: true,
        imported,
        updated,
        skipped,
        excluded,
        fetched: workItems.length,
        scope: scopeDescription,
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
        scope: scopeDescription,
        workerDisabled: failureResult.workerDisabled,
      }
    }
  }

  async getLastSyncInfo(workspaceId: string) {
    const config = await getAdoConfiguration(workspaceId)
    if (!config) {
      return null
    }

    const [latest, workItemTypeRules, scopeRules] = await Promise.all([
      getLatestSyncRun(workspaceId),
      getWorkItemTypeRulesConfig(workspaceId),
      getScopeRulesConfig(workspaceId),
    ])

    return {
      lastSyncAt: latest?.finished_at ?? config.lastSync ?? null,
      lastSyncItemCount: latest?.fetched ?? config.itemCount ?? 0,
      scope: buildScopeDescription(workItemTypeRules, scopeRules),
      status: latest?.status ?? null,
    }
  }

  async getRecentRuns(workspaceId: string, limit = 8) {
    const config = await getAdoConfiguration(workspaceId)
    if (!config) {
      return []
    }

    const [runs, workItemTypeRules, scopeRules] = await Promise.all([
      listRecentSyncRuns(workspaceId, limit),
      getWorkItemTypeRulesConfig(workspaceId),
      getScopeRulesConfig(workspaceId),
    ])
    const scopeDescription = buildScopeDescription(workItemTypeRules, scopeRules)

    return runs.map((run: { id: string; status: string; fetched: number; imported: number; updated: number; skipped: number; error: string | null; started_at: string; finished_at: string | null; duration_ms: number | null }) => ({
      id: run.id,
      status: run.status,
      scope: scopeDescription,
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

/**
 * Extracts metadata context from work item fields based on configured metadata fields.
 * Returns a record keyed by the ADO reference name with the raw values.
 */
function extractMetadataContext(
  fields: Record<string, unknown>,
  metadataFieldConfigs: MetadataFieldConfig[],
): Record<string, unknown> {
  if (metadataFieldConfigs.length === 0) {
    return {}
  }

  const entries = metadataFieldConfigs
    .map((config) => {
      const value = fields[config.adoReferenceName]
      if (value === null || value === undefined) {
        return null
      }
      return [config.adoReferenceName, value]
    })
    .filter(Boolean) as [string, unknown][]

  return Object.fromEntries(entries)
}
