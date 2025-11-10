import { Prisma } from '@prisma/client'
import type { Candidate, Field } from '@prisma/client'

import { prisma } from '@shared/db'
import { candidateRepository } from '@shared/repositories/candidate.repository'
import { buildSuggestionFields, buildSuggestionSlug } from '@shared/suggestions/suggestion-builder'
import type { ClarityReport } from '@shared/types'
import { clarityService } from '@shared/services/clarity.service'

const MAX_SUGGESTION_DEPTH = 1

export interface SuggestionJobPayload {
  candidateId: string
  triggeredBy?: string | null
}

type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export interface SuggestionJobLogger {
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
  logger?: SuggestionJobLogger
  workerId?: string
  generateClarityIfMissing?: boolean
  rateLimiter?: SuggestionRateLimiter
}

export type SuggestionJobResult =
  | { status: 'created'; suggestionId: string }
  | { status: 'skipped'; reason: string }
  | { status: 'missing'; reason: string }

export async function processSuggestionJob(
  payload: SuggestionJobPayload,
  options: ProcessSuggestionOptions = {}
): Promise<SuggestionJobResult> {
  const { logger, workerId, generateClarityIfMissing = true, rateLimiter } = options

  if (!payload?.candidateId) {
    return { status: 'missing', reason: 'candidateId missing in payload' }
  }

  const candidate = await candidateRepository.findById(payload.candidateId)

  if (!candidate) {
    log(logger, 'warn', `Candidate ${payload.candidateId} not found`, { workerId })
    return { status: 'missing', reason: 'Candidate not found (may have been deleted)' }
  }

  if (candidate.kind !== 'ADO_WORK_ITEM') {
    log(logger, 'info', `Candidate ${candidate.id} is already a suggestion`, { workerId })
    return { status: 'skipped', reason: 'Candidate is already a suggestion' }
  }

  if (await exceedsMaxDepth(candidate)) {
    log(logger, 'info', `Candidate ${candidate.id} exceeds max suggestion depth`, { workerId })
    return { status: 'skipped', reason: 'Candidate exceeds max suggestion depth' }
  }

  let clarityReport = candidate.clarityReport as ClarityReport | null

  if (!clarityReport && generateClarityIfMissing) {
    clarityReport = await generateClarityReport(candidate, { logger, workerId, rateLimiter })
  }

  if (!clarityReport || !clarityReport.suggestedImprovements) {
    log(logger, 'info', `No suggested improvements for candidate ${candidate.id}`, { workerId })
    return { status: 'skipped', reason: 'No improvements suggested' }
  }

  const suggestionFields = buildSuggestionFields(candidate, clarityReport)

  if (!suggestionFields) {
    log(logger, 'info', `No actionable improvements for ${candidate.field}`, {
      workerId,
      candidateId: candidate.id,
    })
    return { status: 'skipped', reason: 'No actionable improvements' }
  }

  const duplicate = await prisma.candidate.findFirst({
    where: {
      sourceCandidateId: candidate.id,
      field: candidate.field as Field,
      kind: 'AI_SUGGESTION',
    },
    select: { id: true },
  })

  if (duplicate) {
    log(logger, 'info', `Suggestion already exists for candidate ${candidate.id}`, {
      workerId,
      suggestionId: duplicate.id,
    })
    return { status: 'skipped', reason: 'Suggestion already exists' }
  }

  const suggestion = await candidateRepository.create({
    slug: buildSuggestionSlug(candidate.slug),
    field: candidate.field as Field,
    title: suggestionFields.title,
    description: suggestionFields.description,
    acceptanceCriteria: suggestionFields.acceptanceCriteria,
    context: candidate.context ?? undefined,
    kind: 'AI_SUGGESTION',
    sourceCandidateId: candidate.id,
    clarityScore: clarityReport.clarityScore,
    clarityHash: null,
    clarityReport: Prisma.JsonNull,
    clarityUpdatedAt: null,
  })

  log(logger, 'info', `Created suggestion for candidate ${candidate.id}`, {
    workerId,
    suggestionId: suggestion.id,
  })

  return { status: 'created', suggestionId: suggestion.id }
}

async function generateClarityReport(
  candidate: Candidate,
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
      candidate.title,
      candidate.description,
      candidate.acceptanceCriteria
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
      title: candidate.title,
      description: candidate.description,
      acceptanceCriteria: candidate.acceptanceCriteria,
      previousHash: candidate.clarityHash,
      previousReport: candidate.clarityReport as ClarityReport | null,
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

  await candidateRepository.update(candidate.id, {
    clarityScore: evaluation.report.clarityScore,
    clarityHash: evaluation.hash,
    clarityReport: evaluation.report as unknown as Prisma.InputJsonValue,
    clarityUpdatedAt: evaluation.completedAt,
  })

  return evaluation.report
}

async function exceedsMaxDepth(candidate: Candidate): Promise<boolean> {
  if (!candidate.sourceCandidateId) {
    return false
  }

  let depth = 1
  let currentId: string | null = candidate.sourceCandidateId

  while (currentId && depth < MAX_SUGGESTION_DEPTH) {
    const parent = await candidateRepository.findById(currentId)
    if (!parent || !parent.sourceCandidateId) {
      break
    }
    currentId = parent.sourceCandidateId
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

