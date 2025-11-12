import { createHash } from 'crypto'

import { z } from 'zod'

import { sharedEnv } from '@shared/env'
import { decrypt } from '../crypto/encryption'
import { getAdoConfiguration } from '@/lib/db/queries/settings'
import { findCandidateById } from '@/lib/db/queries/candidates'
import { fetchWorkItemById } from '../ado/fetch-by-id'
import {
  CLARITY_RULES_BY_ID,
  DEFAULT_ACTIVE_CLARITY_RULE_IDS,
  type ClarityRule,
  type ClarityRuleId,
} from '../clarity/rules'
import {
  CLARITY_SYSTEM_PROMPT,
  CLARITY_RESPONSE_SCHEMA,
  buildClarityUserMessage,
} from '../clarity/prompt'
import type { ClarityReport } from '../types'
import type { ADOConfig } from '../ado-client'

const DEFAULT_API_VERSION = sharedEnv.azureOpenAiApiVersion
const DEFAULT_TIMEOUT_MS = 30000

const ClarityResponseValidator = z.object({
  clarityScore: z.coerce.number(),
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

interface ClarityConfig {
  endpoint: string
  deployment: string
  apiKey: string
  rules: ClarityRule[]
}

export interface ClarityEvaluationInput {
  candidateId: string
  organizationId: string
}

export type ClarityEvaluationOutcome =
  | { status: 'disabled'; reason: string }
  | { status: 'skipped'; hash: string; report: ClarityReport | null }
  | { status: 'scored'; hash: string; report: ClarityReport; raw: unknown; completedAt: Date }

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

function normalizeClarityReport(data: z.infer<typeof ClarityResponseValidator>): ClarityReport {
  const acceptanceCriteria = data.suggestedImprovements?.acceptanceCriteria ?? []

  return {
    clarityScore: clampScore(data.clarityScore),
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

function resolveActiveRules(ruleIds: ClarityRuleId[] | undefined): ClarityRule[] {
  const fallback = DEFAULT_ACTIVE_CLARITY_RULE_IDS.map((id) => CLARITY_RULES_BY_ID[id])

  if (!ruleIds || ruleIds.length === 0) {
    return fallback
  }

  const rules = ruleIds
    .map((ruleId) => {
      const rule = CLARITY_RULES_BY_ID[ruleId as ClarityRuleId]
      return rule ?? null
    })
    .filter((rule): rule is ClarityRule => Boolean(rule))

  return rules.length > 0 ? rules : fallback
}

async function fetchClarityConfig(organizationId: string): Promise<ClarityConfig | null> {
  const config = await getAdoConfiguration(organizationId)
  if (!config) {
    return null
  }

  const { clarity_endpoint, clarity_deployment, clarity_api_key_encrypted, clarity_rules } = config

  if (!clarity_endpoint || !clarity_deployment || !clarity_api_key_encrypted) {
    return null
  }

  const apiKey = decrypt(clarity_api_key_encrypted)
  const rules = resolveActiveRules(clarity_rules as ClarityRuleId[])

  return {
    endpoint: clarity_endpoint,
    deployment: clarity_deployment,
    apiKey,
    rules,
  }
}

export class ClarityService {
  constructor(
    private readonly apiVersion: string = DEFAULT_API_VERSION,
    private readonly timeoutMs: number = DEFAULT_TIMEOUT_MS,
  ) {}

  async evaluate(
    input: ClarityEvaluationInput,
    options: { force?: boolean } = {},
  ): Promise<ClarityEvaluationOutcome> {
    const { candidateId, organizationId } = input

    // Step 1: Fetch candidate from database
    const candidate = await findCandidateById(candidateId, organizationId)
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

      const adoConfig = await getAdoConfiguration(organizationId)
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
      title = candidate.title
      description = candidate.description
      acceptanceCriteria = candidate.acceptance_criteria
    }

    // Step 3: Compute hash and check for staleness
    const hash = computeContentHash(title, description, acceptanceCriteria)

    const clarityConfig = await fetchClarityConfig(organizationId)

    if (!clarityConfig) {
      return {
        status: 'disabled',
        reason: 'Clarity scoring is not configured.',
      }
    }

    // Step 4: Skip if content hasn't changed (unless forced)
    if (!options.force && candidate.clarity_hash && candidate.clarity_hash === hash && candidate.clarity_report) {
      return {
        status: 'skipped',
        hash,
        report: candidate.clarity_report as unknown as ClarityReport,
      }
    }

    // Step 5: Score using Azure OpenAI
    const messages = [
      {
        role: 'system',
        content: CLARITY_SYSTEM_PROMPT,
      },
      {
        role: 'user',
        content: buildClarityUserMessage(
          title,
          description,
          normalizeAcceptanceCriteria(acceptanceCriteria),
          clarityConfig.rules,
        ),
      },
    ]

    const requestPayload = {
      messages,
      temperature: 0,
      max_tokens: 800,
      response_format: {
        type: 'json_schema',
        json_schema: CLARITY_RESPONSE_SCHEMA,
      },
    }

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs)

    try {
      const response = await fetch(
        `${clarityConfig.endpoint}/openai/deployments/${clarityConfig.deployment}/chat/completions?api-version=${this.apiVersion}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'api-key': clarityConfig.apiKey,
          },
          body: JSON.stringify(requestPayload),
          signal: controller.signal,
        },
      )

      if (!response.ok) {
        const errorText = await response.text().catch(() => response.statusText)
        throw new Error(`Azure OpenAI request failed: ${response.status} ${errorText}`)
      }

      const completion = await response.json()
      const content = completion?.choices?.[0]?.message?.content

      if (!content || typeof content !== 'string') {
        throw new Error('Azure OpenAI response did not include JSON content.')
      }

      const parsed = JSON.parse(content)
      const validated = ClarityResponseValidator.parse(parsed)
      const report = normalizeClarityReport(validated)

      return {
        status: 'scored',
        hash,
        report,
        raw: parsed,
        completedAt: new Date(),
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Clarity scoring request timed out. Please try again.')
      }
      throw error
    } finally {
      clearTimeout(timeout)
    }
  }
}

export const clarityService = new ClarityService()
