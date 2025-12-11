import type { TaskHandler, TaskContext } from '../runtime/TaskExecutor'
import type { AgentTask } from '../api/BackendApiClient'
import { logger } from '../utils/logger'
import { createAuthenticatedClient } from '../utils/authenticated-http'
import { createAgentProvider, getProviderConfigSummary } from '../providers'
import type { WorkItem } from '@shared/providers/work-item-provider.interface'

// Default and maximum limits for items per sync
const DEFAULT_MAX_ITEMS = 500
const UPSERT_BATCH_SIZE = 200  // Send candidates in batches to avoid timeout

// Minimal fields - agent is a reverse proxy, only needs IDs
const SYNC_FIELDS = [
  'System.Id',
  'System.CreatedDate',  // Optional metadata for audit
]

/**
 * Candidate payload sent to backend for upsert
 * Minimal data - content is fetched on-demand by web app
 */
interface CandidatePayload {
  source_item_id: string
  source_created_at: string
  source_updated_at: string
  context: { workItemId: string }
}

/**
 * Handler for FETCHER tasks - syncs work item IDs from provider
 *
 * This handler acts as a **reverse proxy**:
 * - Discovers work item IDs matching user's filter configuration
 * - Sends minimal data to backend (just IDs and timestamps)
 * - Backend creates candidate records
 * - Web app fetches content/metadata on-demand
 *
 * All filtering (types, area paths, statuses) comes from user configuration.
 * No hardcoded defaults - users must explicitly configure their rules.
 */
export class FetcherHandler implements TaskHandler {
  async execute(task: AgentTask, context: TaskContext): Promise<Record<string, any>> {
    const workspaceConfig = context.workspaceConfig
    if (!workspaceConfig) {
      throw new Error('Workspace config not loaded. Cannot sync without provider configuration.')
    }

    // Log configuration summary (no secrets)
    const configSummary = getProviderConfigSummary(workspaceConfig)
    logger.info('Starting provider sync', {
      taskId: task.id,
      providerType: configSummary.type,
      organization: configSummary.organization,
      project: configSummary.project,
      hasScopeRules: configSummary.hasScopeRules,
      hasWorkItemTypeRules: configSummary.hasWorkItemTypeRules,
      hasStatusRules: configSummary.hasStatusRules,
    })

    // User-configured fetch limit
    const maxItems = context.backendConfig?.workers?.fetcher?.max_items ?? DEFAULT_MAX_ITEMS
    logger.info(`Max items limit: ${maxItems}`)

    try {
      // Create provider from workspace config (uses provider_type)
      const provider = createAgentProvider(workspaceConfig)

      // Fetch work items with user-configured filters
      // All filtering comes from workspace configuration - no hardcoded defaults
      const workItems = await provider.fetchWorkItems({
        limit: maxItems,
        scopeRules: workspaceConfig.scope_rules,
        workItemTypeRules: workspaceConfig.work_item_type_rules,
        statusRules: workspaceConfig.status_rules,
        fields: SYNC_FIELDS,
      })

      logger.info(`Fetched ${workItems.length} work items (max: ${maxItems})`)

      // Transform to minimal payload (reverse proxy - just IDs)
      const candidates = this.transformWorkItems(workItems)
      logger.info(`Transformed ${candidates.length} candidates`)

      // Backend upserts by slug - no duplicates possible
      const result = await this.sendCandidatesToBackend(context, candidates, task.payload.sync_run_id)
      logger.info('Provider sync completed', result)

      return {
        fetched: workItems.length,
        imported: result.imported,
        updated: result.updated,
        skipped: result.skipped,
        success: true,
      }
    } catch (error: any) {
      logger.error('Provider sync failed', { error: error.message })
      throw error
    }
  }

  /**
   * Transform provider work items to minimal candidate payload
   * Only includes what's needed for upsert - content fetched on-demand
   */
  private transformWorkItems(workItems: WorkItem[]): CandidatePayload[] {
    return workItems.map(item => {
      const createdDate = item.fields['System.CreatedDate'] as string
      const changedDate = item.fields['System.ChangedDate'] as string

      return {
        source_item_id: item.id,
        source_created_at: createdDate ?? new Date().toISOString(),
        source_updated_at: changedDate ?? createdDate ?? new Date().toISOString(),
        context: {
          workItemId: item.id,
        },
      }
    })
  }

  /**
   * Send candidates to backend for persistence
   * Sends in batches to avoid timeout on large payloads
   * Backend upserts by unique slug - no duplicates possible
   */
  private async sendCandidatesToBackend(
    context: TaskContext,
    candidates: CandidatePayload[],
    syncRunId?: string
  ): Promise<{ imported: number; updated: number; skipped: number }> {
    const client = createAuthenticatedClient(context)

    // Aggregate results across batches
    let totalImported = 0
    let totalUpdated = 0
    let totalSkipped = 0

    // Send in batches to avoid timeout
    for (let i = 0; i < candidates.length; i += UPSERT_BATCH_SIZE) {
      const batch = candidates.slice(i, i + UPSERT_BATCH_SIZE)
      const batchNumber = Math.floor(i / UPSERT_BATCH_SIZE) + 1
      const totalBatches = Math.ceil(candidates.length / UPSERT_BATCH_SIZE)

      logger.info(`Sending batch ${batchNumber}/${totalBatches} (${batch.length} candidates)`)

      const response = await client.post<{ imported: number; updated: number; skipped: number }>(
        `/api/agent/candidates/upsert`,
        {
          candidates: batch,
          sync_run_id: syncRunId,
        },
        {
          timeout: 120000,  // 2 minute timeout per batch (increased from default 30s)
        }
      )

      totalImported += response.imported
      totalUpdated += response.updated
      totalSkipped += response.skipped
    }

    return {
      imported: totalImported,
      updated: totalUpdated,
      skipped: totalSkipped,
    }
  }
}
