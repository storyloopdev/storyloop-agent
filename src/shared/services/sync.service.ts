import { fetchWorkItemsFromADO, transformADOWorkItem } from '../ado-client'
import { decrypt } from '../crypto/encryption'
import {
  findCandidateByAdoId,
  createCandidate,
  updateCandidate,
} from '@/lib/db/queries/candidates'
import type { Database } from '@/lib/db/database.types'
import {
  getAdoConfiguration,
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

type Candidate = Database['public']['Tables']['candidates']['Row']
type CandidateStatus = 'PENDING' | 'ACCEPTED' | 'NEEDS_REVISION'

export interface SyncResult {
  success: boolean
  error?: string
  imported?: number
  updated?: number
  skipped?: number
  fetched?: number
  scope?: string
  runId?: string
}

const SYNC_SCOPE_DESCRIPTION = "User Story · states ≠ New/Closed/Removed"

export class SyncService {
  async syncFromADO(organizationId: string): Promise<SyncResult> {
    let runId: string | null = null

    try {
      const config = await getAdoConfiguration(organizationId)
      if (!config) {
        return { success: false, error: 'Configuration not found' }
      }

      const patToken = decrypt(config.patToken)

      const run = await startSyncRun(organizationId)
      runId = run.id

      const workItems = await fetchWorkItemsFromADO({
        organization: config.organization,
        project: config.project,
        team: config.team || undefined,
        patToken,
      })

      const metadataFields = resolveMetadataFields(config.metadata_fields ?? [])

      let imported = 0
      let updated = 0
      let skipped = 0

      for (const workItem of workItems) {
        try {
          const transformed = transformADOWorkItem(workItem)

          const filteredContext = pickMetadataContext(transformed.context, metadataFields)

          const existing = await findCandidateByAdoId(
            transformed.adoWorkItemId!,
            organizationId,
          )

          if (existing) {
            const hasChanges =
              existing.title !== transformed.title ||
              existing.description !== transformed.description ||
              existing.acceptance_criteria !== transformed.acceptanceCriteria

            if (hasChanges) {
              await updateCandidate(existing.id, {
                title: transformed.title,
                description: transformed.description,
                acceptance_criteria: transformed.acceptanceCriteria,
                context: filteredContext,
                field: transformed.field,
                status:
                  existing.status === 'NEEDS_REVISION'
                    ? 'PENDING'
                    : existing.status,
              }, organizationId)
              updated++
            } else {
              skipped++
            }
          } else {
            const slug = `ado-${transformed.adoWorkItemId}-${transformed.field.toLowerCase()}`

            await createCandidate({
              slug,
              title: transformed.title,
              description: transformed.description,
              acceptance_criteria: transformed.acceptanceCriteria,
              field: transformed.field,
              context: filteredContext,
              ado_work_item_id: String(transformed.adoWorkItemId!),
              status: 'PENDING',
              kind: 'ADO_WORK_ITEM',
            }, organizationId)
            imported++
          }
        } catch (error) {
          console.error(`Failed to process work item ${workItem.id}:`, error)
        }
      }

      await updateLastSync(organizationId, workItems.length)

      const setupComplete = await isSetupComplete(organizationId)
      if (!setupComplete) {
        await markSetupComplete(organizationId)
      }

      if (runId) {
        await completeSyncRun(runId, workItems.length)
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

      if (runId) {
        try {
          await failSyncRun(runId, message)
        } catch (failError) {
          console.error('Failed to record sync failure:', failError)
        }
      }

      return {
        success: false,
        error: message,
        runId: runId ?? undefined,
        scope: SYNC_SCOPE_DESCRIPTION,
      }
    }
  }

  async getLastSyncInfo(organizationId: string) {
    const config = await getAdoConfiguration(organizationId)
    if (!config) {
      return null
    }

    const latest = await getLatestSyncRun(organizationId)

    return {
      lastSyncAt: latest?.completed_at ?? config.lastSync ?? null,
      lastSyncItemCount: latest?.items_synced ?? config.itemCount ?? 0,
      scope: SYNC_SCOPE_DESCRIPTION,
      status: latest?.status ?? null,
    }
  }

  async getRecentRuns(organizationId: string, limit = 8) {
    const config = await getAdoConfiguration(organizationId)
    if (!config) {
      return []
    }

    const runs = await listRecentSyncRuns(organizationId, limit)

    return runs.map((run) => ({
      id: run.id,
      status: run.status,
      scope: SYNC_SCOPE_DESCRIPTION,
      fetched: run.items_synced,
      imported: 0, // Not tracked in simplified schema
      updated: 0, // Not tracked in simplified schema
      skipped: 0, // Not tracked in simplified schema
      error: run.error,
      startedAt: run.started_at ?? run.created_at,
      finishedAt: run.completed_at,
      durationMs: run.started_at && run.completed_at
        ? new Date(run.completed_at).getTime() - new Date(run.started_at).getTime()
        : null,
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
