import { createHash } from 'crypto'

import { z } from 'zod'

import { sharedEnv } from '@shared/env'
import { decrypt } from '../crypto/encryption'
import { parseAzureOpenAIError } from '../errors'
import { HttpError } from '../errors/http'
import { getAdoConfiguration } from '@/lib/db/queries/settings'
import { getAgentConfig, disableWorkerWithReason } from '@/lib/db/queries/agent-configs'
import { findCandidateById } from '@/lib/db/queries/candidates'
import { getCommentsForAI } from '@/lib/db/queries/review-comments'
import type { WorkerSettings } from '@/lib/db/types/agent.types'
import { fetchWorkItemById } from '../ado/fetch-by-id'
import {
  SUGGESTION_RULES_BY_ID,
  DEFAULT_ACTIVE_SUGGESTION_RULE_IDS,
  type SuggestionRule,
  type SuggestionRuleId,
} from '../suggestion/rules'
import {
  SUGGESTION_SYSTEM_PROMPT,
  SUGGESTION_RESPONSE_SCHEMA,
  buildSuggestionUserMessage,
} from '../suggestion/prompt'
import type { SuggestionReport } from '../types'
import type { ADOConfig } from '../ado-client'
import { serviceHealthService } from './service-health.service'
import { classifyError } from '../resilience/error-classifier'
import { trackAIUsageEvent } from '@/lib/tinybird/events'

const DEFAULT_API_VERSION = sharedEnv.azureOpenAiApiVersion
const DEFAULT_TIMEOUT_MS = 30000

const SuggestionResponseValidator = z.object({
  suggestionScore: z.coerce.number(),
  breakdown: z.object({
    title: z.coerce.number(),
    description: z.coerce.number(),
    acceptanceCriteria: z.coerce.number(),
  }),
  violations: z.array(z.string().trim()).default([]),
  rationale: z.string().min(1),
  suggestedImprovements: z
    .object({
      title: z.union([z.string(), z.null()]).optional(),
      description: z.union([z.string(), z.null()]).optional(),
      acceptanceCriteria: z.array(z.string().trim()).optional(),
    })
    .default({}),
})

interface SuggestionConfig {
  endpoint: string
  deployment: string
  apiKey: string
  rules: SuggestionRule[]
}

export interface SuggestionEvaluationInput {
  candidateId: string
  workspaceId: string
}

export type SuggestionEvaluationOutcome =
  | { status: 'disabled'; reason: string }
  | { status: 'skipped'; hash: string; report: SuggestionReport | null }
  | { status: 'scored'; hash: string; report: SuggestionReport; raw: unknown; completedAt: Date }
  | { status: 'circuit_open'; reason: string }
  | { status: 'error'; error: string; workerDisabled?: boolean }

function clampScore(value: number): number {
  if (Number.isNaN(value)) return 0
  return Math.min(100, Math.max(0, Math.round(value)))
}

function normalizeNullableText(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function normalizeAcceptanceCriteria(value: string): string[] {
  if (!value) {
    return []
  }

  const lines = value
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (lines.length === 0) {
    return []
  }

  return lines
    .map((line) => line.replace(/^\s*(?:[-*]|(\d+[\.\)]))\s*/, '').trim())
    .filter(Boolean)
}

function normalizeSuggestionReport(data: z.infer<typeof SuggestionResponseValidator>): SuggestionReport {
  const acceptanceCriteria = data.suggestedImprovements?.acceptanceCriteria ?? []

  return {
    suggestionScore: clampScore(data.suggestionScore),
    breakdown: {
      title: clampScore(data.breakdown.title),
      description: clampScore(data.breakdown.description),
      acceptanceCriteria: clampScore(data.breakdown.acceptanceCriteria),
    },
    violations: Array.from(
      new Set(
        (data.violations ?? [])
          .map((violation) => violation.trim())
          .filter(Boolean),
      ),
    ),
    rationale: data.rationale.trim(),
    suggestedImprovements: {
      title: normalizeNullableText(data.suggestedImprovements?.title),
      description: normalizeNullableText(data.suggestedImprovements?.description),
      acceptanceCriteria: acceptanceCriteria.map((item) => item.trim()).filter(Boolean),
    },
  }
}

export function computeContentHash(
  title: string,
  description: string,
  acceptanceCriteria: string,
): string {
  return createHash('sha256')
    .update(`${title ?? ''}\n${description ?? ''}\n${acceptanceCriteria ?? ''}`, 'utf8')
    .digest('hex')
}

function resolveActiveRules(ruleIds: SuggestionRuleId[] | undefined): SuggestionRule[] {
  const fallback = DEFAULT_ACTIVE_SUGGESTION_RULE_IDS.map((id) => SUGGESTION_RULES_BY_ID[id])

  if (!ruleIds || ruleIds.length === 0) {
    return fallback
  }

  const rules = ruleIds
    .map((ruleId) => {
      const rule = SUGGESTION_RULES_BY_ID[ruleId as SuggestionRuleId]
      return rule ?? null
    })
    .filter((rule): rule is SuggestionRule => Boolean(rule))

  return rules.length > 0 ? rules : fallback
}

async function fetchSuggestionConfig(workspaceId: string): Promise<SuggestionConfig | null> {
  const config = await getAdoConfiguration(workspaceId)
  if (!config) {
    return null
  }

  const { suggestion_endpoint, suggestion_deployment, suggestion_api_key_encrypted } = config

  if (!suggestion_endpoint || !suggestion_deployment || !suggestion_api_key_encrypted) {
    return null
  }

  // Read rules from worker settings
  const agentConfig = await getAgentConfig(workspaceId)
  const workerSettings = agentConfig?.worker_settings as WorkerSettings | null
  const suggestionSettings = workerSettings?.suggestion

  const apiKey = decrypt(suggestion_api_key_encrypted)
  const rules = resolveActiveRules(suggestionSettings?.active_rules)

  return {
    endpoint: suggestion_endpoint,
    deployment: suggestion_deployment,
    apiKey,
    rules,
  }
}

export class SuggestionService {
  constructor(
    private readonly apiVersion: string = DEFAULT_API_VERSION,
    private readonly timeoutMs: number = DEFAULT_TIMEOUT_MS,
  ) {}

  async evaluate(
    input: SuggestionEvaluationInput,
    options: { force?: boolean } = {},
  ): Promise<SuggestionEvaluationOutcome> {
    const { candidateId, workspaceId } = input

    // Step 1: Fetch candidate from database
    const candidate = await findCandidateById(candidateId, workspaceId)
    if (!candidate) {
      throw new Error(`Candidate ${candidateId} not found`)
    }

    // Step 2: Determine if we need to fetch from ADO or use stored suggestion data
    let title: string
    let description: string
    let acceptanceCriteria: string

    if (candidate.kind === 'ADO_WORK_ITEM') {
      // Fetch from Azure DevOps
      if (!candidate.ado_work_item_id) {
        throw new Error(`Candidate ${candidateId} is marked as ADO work item but has no ado_work_item_id`)
      }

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

      title = adoData.title
      description = adoData.description
      acceptanceCriteria = adoData.acceptanceCriteria
    } else {
      // For AI suggestions, data is stored locally
      title = candidate.title || ''
      description = candidate.description || ''
      acceptanceCriteria = candidate.acceptance_criteria || ''
    }

    // Step 3: Compute hash and check for staleness
    const hash = computeContentHash(title, description, acceptanceCriteria)

    const suggestionConfig = await fetchSuggestionConfig(workspaceId)

    if (!suggestionConfig) {
      return {
        status: 'disabled',
        reason: 'Suggestion scoring is not configured.',
      }
    }

    // Step 4: Skip if content hasn't changed (unless forced)
    if (!options.force && candidate.suggestion_hash && candidate.suggestion_hash === hash && candidate.suggestion_report) {
      return {
        status: 'skipped',
        hash,
        report: candidate.suggestion_report as unknown as SuggestionReport,
      }
    }

    // Step 5: Check circuit breaker before Azure OpenAI call
    const healthCheck = await serviceHealthService.canExecute(workspaceId, 'azure_openai')
    if (!healthCheck.allowed) {
      return {
        status: 'circuit_open',
        reason: healthCheck.reason || 'Azure OpenAI service temporarily unavailable',
      }
    }

    // Step 5.5: Fetch reviewer comments for AI context
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dynamicFieldId = (candidate as any).dynamic_field_id as string | undefined
    const reviewerComments = await getCommentsForAI(candidateId, workspaceId, {
      currentFieldId: dynamicFieldId || null,
      maxCharacters: 800,
      maxComments: 10,
    })

    // Step 6: Score using Azure OpenAI
    const messages = [
      {
        role: 'system',
        content: SUGGESTION_SYSTEM_PROMPT,
      },
      {
        role: 'user',
        content: buildSuggestionUserMessage(
          title,
          description,
          normalizeAcceptanceCriteria(acceptanceCriteria),
          suggestionConfig.rules,
          reviewerComments,
        ),
      },
    ]

    const requestPayload = {
      messages,
      temperature: 0,
      max_tokens: 800,
      response_format: {
        type: 'json_schema',
        json_schema: SUGGESTION_RESPONSE_SCHEMA,
      },
    }

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs)
    const startTime = Date.now()

    try {
      const response = await fetch(
        `${suggestionConfig.endpoint}/openai/deployments/${suggestionConfig.deployment}/chat/completions?api-version=${this.apiVersion}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'api-key': suggestionConfig.apiKey,
          },
          body: JSON.stringify(requestPayload),
          signal: controller.signal,
        },
      )

      if (!response.ok) {
        const errorText = await response.text().catch(() => '')
        const userFriendlyMessage = parseAzureOpenAIError(response.status, errorText, suggestionConfig.deployment)
        throw new HttpError(response.status, userFriendlyMessage, response.headers)
      }

      const completion = await response.json()
      const content = completion?.choices?.[0]?.message?.content

      if (!content || typeof content !== 'string') {
        throw new Error('Azure OpenAI response did not include JSON content.')
      }

      const parsed = JSON.parse(content)
      const validated = SuggestionResponseValidator.parse(parsed)
      const report = normalizeSuggestionReport(validated)

      // Record successful API call
      await serviceHealthService.recordSuccess(workspaceId, 'azure_openai')

      // Track AI usage for cost monitoring
      const usage = completion?.usage as { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number } | undefined
      trackAIUsageEvent({
        workspace_id: workspaceId,
        candidate_id: candidateId,
        model_deployment: suggestionConfig.deployment,
        prompt_tokens: usage?.prompt_tokens ?? 0,
        completion_tokens: usage?.completion_tokens ?? 0,
        total_tokens: usage?.total_tokens ?? 0,
        latency_ms: Date.now() - startTime,
        status: 'success',
      })

      return {
        status: 'scored',
        hash,
        report,
        raw: parsed,
        completedAt: new Date(),
      }
    } catch (error) {
      // Handle abort/timeout errors
      if (error instanceof Error && error.name === 'AbortError') {
        const classified = classifyError(error)
        const failureResult = await serviceHealthService.recordFailure(workspaceId, 'azure_openai', classified)

        // Track AI usage for error monitoring
        trackAIUsageEvent({
          workspace_id: workspaceId,
          candidate_id: candidateId,
          model_deployment: suggestionConfig.deployment,
          prompt_tokens: 0,
          completion_tokens: 0,
          total_tokens: 0,
          latency_ms: Date.now() - startTime,
          status: 'error',
          error_type: 'timeout',
        })

        // Auto-disable affected workers on permanent errors
        if (failureResult.workerDisabled && failureResult.disabledWorkers) {
          await this.disableAffectedWorkers(workspaceId, failureResult)
        }

        return {
          status: 'error',
          error: 'Suggestion scoring request timed out. Please try again.',
          workerDisabled: failureResult.workerDisabled,
        }
      }

      // Classify the error and record it for circuit breaker tracking
      const httpStatus = error instanceof HttpError ? error.status : undefined
      const headers = error instanceof HttpError ? error.headers : undefined
      const classified = classifyError(error, httpStatus, headers)
      const failureResult = await serviceHealthService.recordFailure(workspaceId, 'azure_openai', classified)

      // Track AI usage for error monitoring
      trackAIUsageEvent({
        workspace_id: workspaceId,
        candidate_id: candidateId,
        model_deployment: suggestionConfig.deployment,
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
        latency_ms: Date.now() - startTime,
        status: 'error',
        error_type: classified.category || 'unknown',
      })

      // Auto-disable affected workers on permanent errors (401, 403, 404)
      if (failureResult.workerDisabled && failureResult.disabledWorkers) {
        await this.disableAffectedWorkers(workspaceId, failureResult)
      }

      return {
        status: 'error',
        error: classified.message,
        workerDisabled: failureResult.workerDisabled,
      }
    } finally {
      clearTimeout(timeout)
    }
  }

  /**
   * Helper to disable workers affected by a permanent error
   */
  private async disableAffectedWorkers(
    workspaceId: string,
    failureResult: { disabledWorkers?: string[]; disableReason?: string }
  ): Promise<void> {
    if (!failureResult.disabledWorkers) return

    for (const workerType of failureResult.disabledWorkers) {
      try {
        await disableWorkerWithReason(
          workspaceId,
          workerType as 'fetcher' | 'suggestion' | 'apply' | 'logger' | 'maintain',
          failureResult.disableReason || 'Service error',
          'system'
        )
        console.log(`Auto-disabled ${workerType} worker for workspace ${workspaceId}: ${failureResult.disableReason}`)
      } catch (disableError) {
        console.error(`Failed to disable ${workerType} worker:`, disableError)
      }
    }
  }
}

export const suggestionService = new SuggestionService()
