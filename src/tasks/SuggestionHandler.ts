import type { TaskHandler, TaskContext } from '../runtime/TaskExecutor'
import type { AgentTask } from '../api/BackendApiClient'
import { logger } from '../utils/logger'
import { http } from '../utils/fetch-helper'
import { createAuthenticatedClient } from '../utils/authenticated-http'
import { createHash } from 'crypto'

// Suggestion rule type - pulled from server
interface SuggestionRule {
  id: string
  title: string
  description: string
}

// Candidate with dynamic field support
interface Candidate {
  id: string
  title: string
  description: string
  acceptance_criteria: string
  // Legacy field type (for backward compatibility)
  field: 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA'
  // New dynamic field properties
  dynamic_field_id?: string   // e.g., "system_description", "custom_repro_steps"
  field_content?: string      // The actual content of the target field
  field_label?: string        // Display label for the field
  // Context fields for narrative understanding (not scored)
  context?: Record<string, unknown>
}

// Rule violation detected during evaluation
interface RuleViolation {
  ruleId: string
  ruleTitle: string
  confidence: number  // 0-1
  evidence: string[]
}

// Field-focused suggestion report
interface SuggestionReport {
  field: {
    fieldId: string  // e.g., "system_description"
    label: string    // e.g., "Description"
  }
  ruleViolations: RuleViolation[]
  rationale: string
  suggestedImprovement: string | null
}

/**
 * Handler for SUGGESTION tasks - evaluates work items using AI
 * Uses Azure OpenAI to evaluate work items against rules and generate improvement suggestions
 */
export class SuggestionHandler implements TaskHandler {
  async execute(task: AgentTask, context: TaskContext): Promise<Record<string, any>> {
    logger.info('Starting suggestion evaluation', { taskId: task.id })

    const candidateId = task.payload.candidate_id
    if (!candidateId) {
      throw new Error('candidate_id is required in payload')
    }

    // Get Azure OpenAI configuration
    const openAiConfig = this.getOpenAiConfig(context)
    if (!openAiConfig.endpoint || !openAiConfig.apiKey) {
      throw new Error('Azure OpenAI configuration is incomplete. Set AZURE_OPENAI_ENDPOINT and AZURE_OPENAI_API_KEY')
    }

    // Type assertion after validation
    const validatedConfig = openAiConfig as {
      endpoint: string
      apiKey: string
      deployment: string
      apiVersion: string
    }

    try {
      // 1. Fetch candidate from backend
      const candidate = await this.fetchCandidate(context, candidateId)
      logger.info('Fetched candidate', {
        candidateId,
        title: candidate.title,
        fieldId: candidate.dynamic_field_id || candidate.field,
      })

      // 2. Generate suggestion evaluation using Azure OpenAI
      const report = await this.evaluateSuggestion(validatedConfig, candidate, context)
      logger.info('Generated suggestion report', {
        candidateId,
        fieldId: report.field.fieldId,
        violationsCount: report.ruleViolations.length,
      })

      // 3. Calculate hash of target field content for change detection
      const hash = this.hashFieldContent(candidate)

      // 4. Send report to backend for persistence
      await this.submitSuggestionReport(context, candidateId, report, hash)
      logger.info('Suggestion evaluation completed')

      return {
        candidate_id: candidateId,
        field_id: report.field.fieldId,
        has_suggestion: !!report.suggestedImprovement,
        violations_count: report.ruleViolations.length,
        success: true,
      }
    } catch (error: any) {
      logger.error('Suggestion evaluation failed', { error: error.message })
      throw error
    }
  }

  /**
   * Get Azure OpenAI configuration
   * Prioritizes workspace config (from backend) over agent config (from .env)
   */
  private getOpenAiConfig(context: TaskContext) {
    // Prefer workspace config from backend (supports admin portal changes)
    if (context.workspaceConfig) {
      return {
        endpoint: context.workspaceConfig.azure_openai_endpoint,
        apiKey: context.workspaceConfig.azure_openai_api_key,
        deployment: context.workspaceConfig.azure_openai_deployment || 'gpt-4',
        apiVersion: context.workspaceConfig.azure_openai_api_version || '2024-02-15-preview',
      }
    }

    // Fallback to agent config from .env (for backward compatibility)
    return {
      endpoint: context.config.azureOpenAiEndpoint,
      apiKey: context.config.azureOpenAiApiKey,
      deployment: context.config.azureOpenAiDeployment || 'gpt-4',
      apiVersion: context.config.azureOpenAiApiVersion || '2024-02-15-preview',
    }
  }

  /**
   * Fetch candidate from backend
   */
  private async fetchCandidate(context: TaskContext, candidateId: string): Promise<Candidate> {
    const client = createAuthenticatedClient(context)
    return await client.get<Candidate>(`/api/agent/candidates/${candidateId}`)
  }

  /**
   * Evaluate work item field using Azure OpenAI
   * Field-focused evaluation: checks the target field against user-defined rules
   */
  private async evaluateSuggestion(
    config: {
      endpoint: string
      apiKey: string
      deployment: string
      apiVersion: string
    },
    candidate: Candidate,
    context: TaskContext
  ): Promise<SuggestionReport> {
    // Fetch rules from server (server is source of truth)
    const rules = await this.fetchSuggestionRules(context)
    const targetField = this.getTargetField(candidate)
    const prompt = this.buildSuggestionPrompt(candidate, rules)

    const url = `${config.endpoint}/openai/deployments/${config.deployment}/chat/completions?api-version=${config.apiVersion}`

    const systemPrompt = `You are an expert at evaluating work item fields for software development teams.

Your role is to:
1. Focus ONLY on the target field being evaluated
2. Use context fields for narrative understanding only - do NOT critique them
3. Evaluate against the user-defined rules provided
4. If no rules are provided, assess general quality, clarity, and completeness
5. Be specific about rule violations with concrete evidence from the text
6. Provide actionable improvement suggestions when violations are found`

    // Build JSON Schema for structured output - eliminates malformed responses
    const responseSchema = this.buildResponseSchema(rules)

    const response = await http.post<any>(
      url,
      {
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt },
        ],
        temperature: 0.3,
        max_tokens: 2000,
        response_format: {
          type: 'json_schema',
          json_schema: {
            name: 'suggestion_report',
            strict: true,
            schema: responseSchema,
          },
        },
      },
      {
        headers: {
          'api-key': config.apiKey,
          'Content-Type': 'application/json',
        },
      }
    )

    const content = response.choices[0].message.content
    const parsed = JSON.parse(content)

    // Validate rule IDs against actual rules (AI might hallucinate)
    const validRuleIds = new Set(rules.map(r => r.id))
    const validViolations = parsed.ruleViolations.filter((v: RuleViolation) => {
      if (validRuleIds.has(v.ruleId)) return true
      logger.warn('Skipping violation with unknown rule ID', { ruleId: v.ruleId })
      return false
    })

    return {
      field: {
        fieldId: targetField.id,
        label: targetField.label,
      },
      ruleViolations: validViolations,
      rationale: parsed.rationale,
      suggestedImprovement: parsed.suggestedImprovement,
    }
  }

  /**
   * Build JSON Schema for structured output
   * Constrains ruleId to actual rule IDs when rules exist
   */
  private buildResponseSchema(rules: SuggestionRule[]): object {
    const ruleViolationSchema: object = rules.length > 0
      ? {
          type: 'object',
          properties: {
            ruleId: { type: 'string', enum: rules.map(r => r.id) },
            ruleTitle: { type: 'string' },
            confidence: { type: 'number', minimum: 0, maximum: 1 },
            evidence: { type: 'array', items: { type: 'string' } },
          },
          required: ['ruleId', 'ruleTitle', 'confidence', 'evidence'],
          additionalProperties: false,
        }
      : {
          type: 'object',
          properties: {
            ruleId: { type: 'string' },
            ruleTitle: { type: 'string' },
            confidence: { type: 'number', minimum: 0, maximum: 1 },
            evidence: { type: 'array', items: { type: 'string' } },
          },
          required: ['ruleId', 'ruleTitle', 'confidence', 'evidence'],
          additionalProperties: false,
        }

    return {
      type: 'object',
      properties: {
        ruleViolations: { type: 'array', items: ruleViolationSchema },
        rationale: { type: 'string' },
        suggestedImprovement: { type: ['string', 'null'] },
      },
      required: ['ruleViolations', 'rationale', 'suggestedImprovement'],
      additionalProperties: false,
    }
  }

  /**
   * Fetch suggestion rules from server
   * Server provides the rule definitions - agent does not duplicate them
   */
  private async fetchSuggestionRules(context: TaskContext): Promise<SuggestionRule[]> {
    const client = createAuthenticatedClient(context)
    try {
      const rules = await client.get<SuggestionRule[]>('/api/agent/suggestion/rules')
      return rules
    } catch (error) {
      logger.warn('Failed to fetch suggestion rules from server, using fallback prompt', { error })
      return []
    }
  }

  /**
   * Get target field info from candidate
   * Uses new dynamic fields if available, falls back to legacy field type
   */
  private getTargetField(candidate: Candidate): { id: string; label: string; content: string } {
    // Prefer new dynamic field properties
    if (candidate.dynamic_field_id && candidate.field_content) {
      return {
        id: candidate.dynamic_field_id,
        label: candidate.field_label || candidate.dynamic_field_id,
        content: candidate.field_content,
      }
    }

    // Fallback to legacy field type for backward compatibility
    const fieldMap: Record<string, { id: string; label: string; content: string }> = {
      TITLE: { id: 'system_title', label: 'Title', content: candidate.title },
      DESCRIPTION: { id: 'system_description', label: 'Description', content: candidate.description },
      ACCEPTANCE_CRITERIA: { id: 'system_acceptance_criteria', label: 'Acceptance Criteria', content: candidate.acceptance_criteria },
    }

    return fieldMap[candidate.field] || fieldMap.DESCRIPTION
  }

  /**
   * Build context fields for narrative understanding (not scored)
   */
  private buildContextFields(candidate: Candidate, targetFieldId: string): Array<{ label: string; content: string }> {
    const contextFields: Array<{ label: string; content: string }> = []

    // Add standard fields as context (excluding target field)
    if (targetFieldId !== 'system_title' && candidate.title) {
      contextFields.push({ label: 'Title', content: candidate.title })
    }
    if (targetFieldId !== 'system_description' && candidate.description) {
      contextFields.push({ label: 'Description', content: candidate.description })
    }
    if (targetFieldId !== 'system_acceptance_criteria' && candidate.acceptance_criteria) {
      contextFields.push({ label: 'Acceptance Criteria', content: candidate.acceptance_criteria })
    }

    // Add any additional context from the candidate
    if (candidate.context) {
      for (const [key, value] of Object.entries(candidate.context)) {
        if (value && typeof value === 'string') {
          contextFields.push({ label: key, content: value })
        }
      }
    }

    return contextFields
  }

  /**
   * Build field-focused suggestion evaluation prompt
   * Evaluates ONLY the target field, using context fields for narrative understanding
   */
  private buildSuggestionPrompt(candidate: Candidate, rules: SuggestionRule[]): string {
    const targetField = this.getTargetField(candidate)
    const contextFields = this.buildContextFields(candidate, targetField.id)

    // Build evaluation criteria from server-provided rules
    const rulesSection = rules.length > 0
      ? rules.map(rule => `- **${rule.title}** (id: ${rule.id}): ${rule.description}`).join('\n')
      : '(No specific rules configured - assess general quality, clarity, and completeness)'

    // Build context section
    const contextSection = contextFields.length > 0
      ? contextFields.map(f => `**${f.label}:**\n${f.content || '(empty)'}`).join('\n\n')
      : '(No additional context available)'

    logger.debug('Building field-focused suggestion prompt', {
      targetFieldId: targetField.id,
      targetFieldLabel: targetField.label,
      contextFieldCount: contextFields.length,
      ruleCount: rules.length,
      ruleIds: rules.map(r => r.id),
    })

    // Build rules reference for violations
    const rulesReference = rules.length > 0
      ? `\n\nValid rule IDs: ${rules.map(r => `"${r.id}"`).join(', ')}`
      : ''

    return `Evaluate the target field against the rules provided.

## TARGET FIELD: ${targetField.label}

${targetField.content || '(empty)'}

## RULES
${rulesSection}

## CONTEXT (for understanding only - do NOT evaluate)
${contextSection}

## INSTRUCTIONS
1. For each rule violation, use the exact rule ID from the list${rulesReference}
2. Include specific evidence (quotes or observations) for each violation
3. Explain your findings in the rationale
4. If any violations are found, provide an improved version of the field content`
  }

  /**
   * Calculate hash of target field content for change detection
   * Uses SHA-256 - only hashes the field being evaluated
   */
  private hashFieldContent(candidate: Candidate): string {
    const targetField = this.getTargetField(candidate)
    return createHash('sha256').update(targetField.content || '').digest('hex')
  }

  /**
   * Submit suggestion report to backend
   */
  private async submitSuggestionReport(
    context: TaskContext,
    candidateId: string,
    report: SuggestionReport,
    hash: string
  ): Promise<void> {
    const client = createAuthenticatedClient(context)
    await client.post(
      `/api/agent/suggestion/report`,
      {
        candidate_id: candidateId,
        report,
        hash,
        tokens_used: 0, // Would track actual token usage
      }
    )
  }
}