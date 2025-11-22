import { findCandidateById, updateCandidate, createCandidate } from '@/lib/db/queries/candidates'
import { createSupabaseAdminClient } from '@/lib/supabase/server'
import { buildSuggestionFields, buildSuggestionSlug } from '@shared/suggestions/suggestion-builder'
import { fetchWorkItemById } from '@shared/ado/fetch-by-id'
import { getAdoConfiguration } from '@/lib/db/queries/settings'
import { decrypt } from '@shared/crypto/encryption'
import type { ClarityReport } from '@shared/types'
import { clarityService } from '@shared/services/clarity.service'
import type { Database } from '@/lib/db/database.types'
import type { Json } from '@/lib/db/database.types'
import type { ADOConfig } from '@shared/ado-client'

type Candidate = Database['public']['Tables']['candidates']['Row']
type FieldType = 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA'

const MAX_SUGGESTION_DEPTH = 1

export interface SuggestionTask {
  candidateId: string
  triggeredBy?: string | null
}

type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export interface SuggestionTaskLogger {
  (level: LogLevel, message: string, meta?: Record<string, unknown>): void
}

export interface RateLimiterStatus {
  tokensAvailable: number
  tokensMax: number
  requestsAvailable: number
  requestsMax: number
  hourlyCost: string
  hourlyCostMax: number
  utilizationPercent: number
}

export interface SuggestionRateLimiter {
  estimateTokens(title: string, description: string, acceptanceCriteria: string): number
  checkLimit(estimatedTokens: number): Promise<number>
  recordUsage(actualTokens: number): void
  getStatus(): RateLimiterStatus
}

export interface ProcessSuggestionOptions {
  logger?: SuggestionTaskLogger
  workerId?: string
  generateClarityIfMissing?: boolean
  rateLimiter?: SuggestionRateLimiter
}

export type SuggestionTaskResult =
  | { status: 'created'; suggestionId: string }
  | { status: 'skipped'; reason: string }
  | { status: 'missing'; reason: string }

export async function processSuggestionTask(
  task: SuggestionTask,
  options: ProcessSuggestionOptions = {}
): Promise<SuggestionTaskResult> {
  const { logger, workerId, generateClarityIfMissing = true, rateLimiter } = options

  if (!task?.candidateId) {
    return { status: 'missing', reason: 'candidateId missing in task' }
  }

  // First fetch without workspaceId to get the workspaceId from the candidate
  // Background jobs have workspaceId in the job record, which comes from the candidate
  const supabase = createSupabaseAdminClient()
  const { data: candidateData, error: candidateError } = await supabase
    .from('candidates')
    .select('*')
    .eq('id', task.candidateId)
    .single()

  if (candidateError || !candidateData) {
    log(logger, 'warn', `Candidate ${task.candidateId} not found`, { workerId })
    return { status: 'missing', reason: 'Candidate not found (may have been deleted)' }
  }

  const candidate = candidateData as Candidate
  const workspaceId = candidate.workspace_id

  if (candidate.kind !== 'ADO_WORK_ITEM') {
    log(logger, 'info', `Candidate ${candidate.id} is already a suggestion`, { workerId })
    return { status: 'skipped', reason: 'Candidate is already a suggestion' }
  }

  if (await exceedsMaxDepth(candidate)) {
    log(logger, 'info', `Candidate ${candidate.id} exceeds max suggestion depth`, { workerId })
    return { status: 'skipped', reason: 'Candidate exceeds max suggestion depth' }
  }

  // Fetch ADO data if this is an ADO work item (for building suggestions from latest data)
  let enrichedCandidate = candidate
  if (candidate.kind === 'ADO_WORK_ITEM' && candidate.ado_work_item_id) {
    const adoConfig = await getAdoConfiguration(workspaceId)
    if (!adoConfig) {
      throw new Error('Azure DevOps configuration not found')
    }

    const adoData = await fetchWorkItemById(
      {
        organization: adoConfig.organization,
        project: adoConfig.project,
        patToken: decrypt(adoConfig.pat_token_encrypted!),
      } as ADOConfig,
      candidate.ado_work_item_id,
    )

    // Create enriched candidate with ADO data
    enrichedCandidate = {
      ...candidate,
      title: adoData.title,
      description: adoData.description,
      acceptance_criteria: adoData.acceptanceCriteria,
    }
  }

  let clarityReport = candidate.clarity_report as ClarityReport | null

  if (!clarityReport && generateClarityIfMissing) {
    clarityReport = await generateClarityReport(candidate, workspaceId, { logger, workerId, rateLimiter })
  }

  if (!clarityReport || !clarityReport.suggestedImprovements) {
    log(logger, 'info', `No suggested improvements for candidate ${candidate.id}`, { workerId })
    return { status: 'skipped', reason: 'No improvements suggested' }
  }

  // Use enriched candidate (with fresh ADO data) to build suggestions
  const suggestionFields = buildSuggestionFields(enrichedCandidate, clarityReport)

  if (!suggestionFields) {
    log(logger, 'info', `No actionable improvements for ${candidate.field}`, {
      workerId,
      candidateId: candidate.id,
    })
    return { status: 'skipped', reason: 'No actionable improvements' }
  }

  // Check for existing suggestion
  const { data: duplicate } = await supabase
    .from('candidates')
    .select('id')
    .eq('source_candidate_id', candidate.id)
    .eq('field', candidate.field)
    .eq('kind', 'AI_SUGGESTION')
    .eq('organization_id', workspaceId)
    .single()

  if (duplicate) {
    const duplicateData = duplicate as unknown as { id: string }
    log(logger, 'info', `Suggestion already exists for candidate ${candidate.id}`, {
      workerId,
      suggestionId: duplicateData.id,
    })
    return { status: 'skipped', reason: 'Suggestion already exists' }
  }

  const suggestion = await createCandidate({
    slug: buildSuggestionSlug(candidate.slug),
    field: candidate.field as FieldType,
    title: suggestionFields.title,
    description: suggestionFields.description,
    acceptance_criteria: suggestionFields.acceptanceCriteria,
    context: candidate.context ?? undefined,
    kind: 'AI_SUGGESTION',
    source_candidate_id: candidate.id,
    clarity_score: clarityReport.clarityScore,
    clarity_hash: null,
    clarity_report: null,
    clarity_updated_at: null,
    status: 'PENDING',
  }, workspaceId)

  log(logger, 'info', `Created suggestion for candidate ${candidate.id}`, {
    workerId,
    suggestionId: suggestion.id,
  })

  return { status: 'created', suggestionId: suggestion.id }
}

async function generateClarityReport(
  candidate: Candidate,
  workspaceId: string,
  options: {
    logger?: SuggestionJobLogger
    workerId?: string
    rateLimiter?: SuggestionRateLimiter
  }
): Promise<ClarityReport | null> {
  const { logger, workerId, rateLimiter } = options

  let estimatedTokens: number | null = null

  if (rateLimiter) {
    estimatedTokens = rateLimiter.estimateTokens(
      candidate.title || '',
      candidate.description || '',
      candidate.acceptance_criteria || ''
    )

    const waitMs = await rateLimiter.checkLimit(estimatedTokens)
    if (waitMs > 0) {
      log(logger, 'warn', `Rate limited for ${waitMs}ms`, { workerId })
      await sleep(waitMs)
    }

    const status = rateLimiter.getStatus()
    log(logger, 'debug', 'Rate limiter status', { workerId, status })
  }

  const evaluation = await clarityService.evaluate(
    {
      candidateId: candidate.id,
      workspaceId: workspaceId,
    },
    { force: true }
  )

  if (evaluation.status !== 'scored') {
    log(logger, 'warn', `Clarity scoring unavailable: ${evaluation.status}`, { workerId })
    return null
  }

  if (rateLimiter && estimatedTokens) {
    rateLimiter.recordUsage(Math.ceil(estimatedTokens * 1.2))
  }

  await updateCandidate(candidate.id, {
    clarity_score: evaluation.report.clarityScore,
    clarity_hash: evaluation.hash,
    clarity_report: evaluation.report as unknown as Json,
    clarity_updated_at: evaluation.completedAt.toISOString(),
  }, workspaceId)

  return evaluation.report
}

async function exceedsMaxDepth(candidate: Candidate): Promise<boolean> {
  if (!candidate.source_candidate_id) {
    return false
  }

  let depth = 1
  let currentId: string | null = candidate.source_candidate_id

  while (currentId && depth < MAX_SUGGESTION_DEPTH) {
    const supabase = createSupabaseAdminClient()
    const { data: parent } = await supabase
      .from('candidates')
      .select('*')
      .eq('id', currentId)
      .single()

    const parentData = parent as unknown as { source_candidate_id?: string } | null
    if (!parentData || !parentData.source_candidate_id) {
      break
    }
    currentId = parentData.source_candidate_id
    depth += 1
  }

  return depth >= MAX_SUGGESTION_DEPTH
}

function log(
  logger: SuggestionJobLogger | undefined,
  level: LogLevel,
  message: string,
  meta?: Record<string, unknown>
) {
  if (logger) {
    logger(level, message, meta)
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// Backward compatibility: export the task function with the old name
export const processSuggestionJob = processSuggestionTask
