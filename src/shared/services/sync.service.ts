import { CandidateStatus, Prisma } from '@prisma/client'

import { fetchWorkItemsFromADO, transformADOWorkItem } from '../ado-client'
import { decrypt } from '../crypto/encryption'
import { candidateRepository } from '../repositories/candidate.repository'
import { setupRepository } from '../repositories/setup.repository'
import { syncRunRepository } from '../repositories/sync-run.repository'
import {
  DEFAULT_METADATA_FIELDS,
  type MetadataFieldId,
  isMetadataFieldId,
} from '../metadata'
import type { ClarityReport } from '../types'
import { clarityService } from './clarity.service'

interface ClarityEvaluationFields {
  clarityScore: number
  clarityHash: string
  clarityReport: ClarityReport
  clarityUpdatedAt: Date
}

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
  async syncFromADO(): Promise<SyncResult> {
    let runId: string | null = null

    try {
      const config = await setupRepository.getConfiguration()
      if (!config) {
        return { success: false, error: 'Configuration not found' }
      }

      const patToken = decrypt(config.patTokenEncrypted)

      const run = await syncRunRepository.startRun(config.id, SYNC_SCOPE_DESCRIPTION)
      runId = run.id

      const workItems = await fetchWorkItemsFromADO({
        organization: config.organization,
        project: config.project,
        team: config.team || undefined,
        patToken,
      })

      const metadataFields = resolveMetadataFields(config.metadataFields)

      let imported = 0
      let updated = 0
      let skipped = 0

      for (const workItem of workItems) {
        try {
          const transformed = transformADOWorkItem(workItem)

          const filteredContext = pickMetadataContext(transformed.context, metadataFields)

          const existing = await candidateRepository.findByAdoWorkItemId(
            transformed.adoWorkItemId!,
          )

          let clarityFields: ClarityEvaluationFields | null = null

          try {
            const clarityEvaluation = await clarityService.evaluate({
              title: transformed.title,
              description: transformed.description,
              acceptanceCriteria: transformed.acceptanceCriteria,
              previousHash: existing?.clarityHash ?? null,
              previousReport: (existing?.clarityReport as ClarityReport | null) ?? null,
            })

            if (clarityEvaluation.status === 'scored') {
              clarityFields = {
                clarityScore: clarityEvaluation.report.clarityScore,
                clarityHash: clarityEvaluation.hash,
                clarityReport: clarityEvaluation.report,
                clarityUpdatedAt: clarityEvaluation.completedAt,
              }
            }
          } catch (clarityError) {
            console.error(`Failed to evaluate clarity for work item ${workItem.id}:`, clarityError)
          }

          if (existing) {
            const hasChanges =
              existing.title !== transformed.title ||
              existing.description !== transformed.description ||
              existing.acceptanceCriteria !== transformed.acceptanceCriteria

            if (hasChanges) {
              const updatePayload: Parameters<typeof candidateRepository.update>[1] = {
                title: transformed.title,
                description: transformed.description,
                acceptanceCriteria: transformed.acceptanceCriteria,
                context: filteredContext,
                field: transformed.field,
                status:
                  existing.status === CandidateStatus.NEEDS_REVISION
                    ? CandidateStatus.PENDING
                    : existing.status,
              }

              if (clarityFields) {
                updatePayload.clarityScore = clarityFields.clarityScore
                updatePayload.clarityHash = clarityFields.clarityHash
                updatePayload.clarityReport = clarityFields.clarityReport as unknown as Prisma.InputJsonValue
                updatePayload.clarityUpdatedAt = clarityFields.clarityUpdatedAt
              }

              await candidateRepository.update(existing.id, updatePayload)
              updated++
            } else {
              skipped++
            }
          } else {
            await candidateRepository.create({
              ...transformed,
              context: filteredContext,
              adoWorkItemId: transformed.adoWorkItemId!,
              ...(clarityFields
                ? {
                    clarityScore: clarityFields.clarityScore,
                    clarityHash: clarityFields.clarityHash,
                    clarityReport: clarityFields.clarityReport as unknown as Prisma.InputJsonValue,
                    clarityUpdatedAt: clarityFields.clarityUpdatedAt,
                  }
                : {}),
            })
            imported++
          }
        } catch (error) {
          console.error(`Failed to process work item ${workItem.id}:`, error)
        }
      }

      await setupRepository.updateSyncInfo(config.id, workItems.length)
      if (!config.setupComplete) {
        await setupRepository.markSetupComplete(config.id)
      }

      await syncRunRepository.completeRun(runId, {
        fetched: workItems.length,
        imported,
        updated,
        skipped,
        details: {
          organization: config.organization,
          project: config.project,
        },
      })

      return {
        success: true,
        imported,
        updated,
        skipped,
        fetched: workItems.length,
        scope: SYNC_SCOPE_DESCRIPTION,
        runId,
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sync failed unexpectedly'
      console.error('Sync error:', error)

      if (runId) {
        try {
          await syncRunRepository.failRun(runId, message)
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

  async getLastSyncInfo() {
    const config = await setupRepository.getConfiguration()
    if (!config) {
      return null
    }

    const runs = await syncRunRepository.findRecentByConfiguration(config.id, 1)
    const latest = runs[0]

    return {
      lastSyncAt: latest?.finishedAt ?? config.lastSyncAt,
      lastSyncItemCount: latest?.fetched ?? config.lastSyncItemCount ?? 0,
      scope: latest?.scope ?? SYNC_SCOPE_DESCRIPTION,
      status: latest?.status ?? null,
    }
  }

  async getRecentRuns(limit = 8) {
    const config = await setupRepository.getConfiguration()
    if (!config) {
      return []
    }

    const runs = await syncRunRepository.findRecentByConfiguration(config.id, limit)

    return runs.map((run) => ({
      id: run.id,
      status: run.status,
      scope: run.scope,
      fetched: run.fetched,
      imported: run.imported,
      updated: run.updated,
      skipped: run.skipped,
      error: run.error,
      startedAt: run.startedAt.toISOString(),
      finishedAt: run.finishedAt ? run.finishedAt.toISOString() : null,
      durationMs: run.durationMs,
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
