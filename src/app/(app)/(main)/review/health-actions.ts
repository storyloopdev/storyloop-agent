'use server'

import { authActionWithWorkspace } from '@/lib/actions'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { decrypt } from '@shared/crypto/encryption'
import { formatNetworkError, parseAzureOpenAIError } from '@shared/errors'
import { setupService } from '@shared/services/setup.service'
import { getReviewFieldsConfig, getScopeRulesConfig } from '@/lib/db/queries/settings'
import { formatPathForDisplay, getOperatorLabel } from '@shared/scope-config'
import { countPendingCandidatesByField } from '@/lib/db/queries/candidates'
import { getConfiguredFieldIds } from '@shared/review-fields'

export type HealthCheckResult = {
  success: boolean
  message: string
}

/**
 * Checks database connectivity
 * Simple ping to verify Supabase is reachable
 */
export const checkDatabase = authActionWithWorkspace.action(
  async (): Promise<HealthCheckResult> => {
    const supabase = await createServerSupabaseClient()

    // Simple query to verify connectivity
    const { error } = await supabase.from('workspaces').select('id').limit(1)

    if (error) {
      return {
        success: false,
        message: `Database connection failed: ${error.message}`,
      }
    }

    return {
      success: true,
      message: 'Database connected successfully',
    }
  }
)

/**
 * Checks Azure DevOps connection using saved credentials
 * Returns error if not configured or connection fails
 */
export const checkAdoConnection = authActionWithWorkspace.action(
  async ({ ctx }): Promise<HealthCheckResult> => {
    const config = await setupService.getConfiguration(ctx.workspaceId)

    if (!config) {
      return {
        success: false,
        message: 'Azure DevOps not configured',
      }
    }

    if (!config.organization || !config.project) {
      return {
        success: false,
        message: 'Azure DevOps organization or project not set',
      }
    }

    if (!config.pat_token_encrypted) {
      return {
        success: false,
        message: 'Azure DevOps PAT token not configured',
      }
    }

    try {
      const patToken = decrypt(config.pat_token_encrypted)

      const result = await setupService.testADOConnection({
        organization: config.organization,
        project: config.project,
        patToken,
      })

      if (!result.success) {
        return {
          success: false,
          message: result.error || 'Azure DevOps connection failed',
        }
      }

      return {
        success: true,
        message: 'Azure DevOps connected successfully',
      }
    } catch (error) {
      return {
        success: false,
        message: formatNetworkError(error, 'Azure DevOps connection'),
      }
    }
  }
)

/**
 * Checks Azure OpenAI connection using saved credentials
 * Returns skipped status if not configured (optional feature)
 */
export const checkOpenAIConnection = authActionWithWorkspace.action(
  async ({ ctx }): Promise<HealthCheckResult & { skipped?: boolean }> => {
    const config = await setupService.getConfiguration(ctx.workspaceId)

    if (!config) {
      return {
        success: true,
        skipped: true,
        message: 'Azure OpenAI not configured (optional)',
      }
    }

    if (
      !config.suggestion_endpoint ||
      !config.suggestion_deployment ||
      !config.suggestion_api_key_encrypted
    ) {
      return {
        success: true,
        skipped: true,
        message: 'Azure OpenAI not configured (optional)',
      }
    }

    try {
      const apiKey = decrypt(config.suggestion_api_key_encrypted)

      const testPayload = {
        messages: [
          { role: 'system', content: 'You are a helpful assistant.' },
          { role: 'user', content: 'Say "ok".' },
        ],
        max_tokens: 5,
      }

      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 10000)

      try {
        const response = await fetch(
          `${config.suggestion_endpoint}/openai/deployments/${config.suggestion_deployment}/chat/completions?api-version=2024-08-01-preview`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'api-key': apiKey,
            },
            body: JSON.stringify(testPayload),
            signal: controller.signal,
          }
        )

        if (!response.ok) {
          const responseText = await response.text().catch(() => '')
          return {
            success: false,
            message: parseAzureOpenAIError(
              response.status,
              responseText,
              config.suggestion_deployment
            ),
          }
        }

        return {
          success: true,
          message: 'Azure OpenAI connected successfully',
        }
      } finally {
        clearTimeout(timeout)
      }
    } catch (error) {
      return {
        success: false,
        message: formatNetworkError(error, 'Azure OpenAI connection'),
      }
    }
  }
)

/**
 * Checks if scope (area path) rules are configured
 * Returns error if no scope rules are configured (blocking requirement)
 */
export const checkScopeConfig = authActionWithWorkspace.action(
  async ({ ctx }): Promise<HealthCheckResult> => {
    try {
      const scopeRules = await getScopeRulesConfig(ctx.workspaceId)

      if (scopeRules.length === 0) {
        return {
          success: false,
          message: 'No scope configured. Add area path rules in Azure DevOps settings.',
        }
      }

      // Format scope rules for display
      const rulesDisplay = scopeRules.map(r =>
        `${getOperatorLabel(r.operator)} ${formatPathForDisplay(r.path)}`
      ).join(', ')

      return {
        success: true,
        message: `Scope: ${rulesDisplay}`,
      }
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to check scope configuration',
      }
    }
  }
)

/**
 * Checks if review fields are configured
 * Returns error if no fields are configured (blocking requirement)
 */
export const checkReviewFieldsConfig = authActionWithWorkspace.action(
  async ({ ctx }): Promise<HealthCheckResult> => {
    try {
      const reviewFields = await getReviewFieldsConfig(ctx.workspaceId)

      if (reviewFields.length === 0) {
        return {
          success: false,
          message: 'No review fields configured. Configure fields in Azure DevOps settings.',
        }
      }

      return {
        success: true,
        message: `${reviewFields.length} review field${reviewFields.length > 1 ? 's' : ''} configured`,
      }
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to check review fields configuration',
      }
    }
  }
)

export type DataCheckResult = {
  hasPendingItems: boolean
  pendingCount: number
  message: string
}

/**
 * Checks if there are pending candidates to review
 * Only counts candidates matching currently enabled review fields
 * (same filter as the review page uses to show candidates)
 */
export const checkPendingData = authActionWithWorkspace.action(
  async ({ ctx }): Promise<DataCheckResult> => {
    try {
      // Get configured review fields - must match what review page uses
      const reviewFields = await getReviewFieldsConfig(ctx.workspaceId)
      const enabledFieldIds = getConfiguredFieldIds(reviewFields)

      // Count only pending candidates for enabled fields
      const pendingCount = await countPendingCandidatesByField(ctx.workspaceId, enabledFieldIds)

      if (pendingCount === 0) {
        return {
          hasPendingItems: false,
          pendingCount: 0,
          message: 'All caught up! No items pending review.',
        }
      }

      return {
        hasPendingItems: true,
        pendingCount,
        message: `${pendingCount} item${pendingCount > 1 ? 's' : ''} pending review`,
      }
    } catch (error) {
      // If we can't check, assume there might be data
      return {
        hasPendingItems: false,
        pendingCount: 0,
        message: error instanceof Error ? error.message : 'Failed to check pending items',
      }
    }
  }
)
