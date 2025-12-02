import { NextRequest, NextResponse } from 'next/server'
import { problem } from '@/lib/api/problem'
import { requireAgentAuth } from '@/lib/auth/agent-guards'
import { getAgentConfig } from '@/lib/db/queries/agent-configs'
import {
  DEFAULT_SUGGESTION_RULES,
  SUGGESTION_RULES_BY_ID,
  type SuggestionRuleId,
} from '@shared/suggestion/rules'

/**
 * GET /api/agent/suggestion/rules
 * Get active suggestion rules for the workspace
 * Returns full rule definitions (id, title, description) for use in prompts
 */
export async function GET(request: NextRequest) {
  try {
    const { auth, error } = await requireAgentAuth(request)
    if (error) return error

    // Get agent config to find active rules
    const config = await getAgentConfig(auth.workspace_id)

    // Get active rule IDs from config, or use defaults
    const activeRuleIds: SuggestionRuleId[] =
      config?.worker_settings?.suggestion?.active_rules ||
      DEFAULT_SUGGESTION_RULES.filter(r => r.defaultOn !== false).map(r => r.id)

    // Map rule IDs to full definitions
    const rules = activeRuleIds
      .map(id => SUGGESTION_RULES_BY_ID[id])
      .filter(Boolean)
      .map(rule => ({
        id: rule.id,
        title: rule.title,
        description: rule.description,
      }))

    return NextResponse.json(rules)
  } catch (error) {
    console.error('Agent suggestion rules error:', error)
    const detail = error instanceof Error ? error.message : undefined
    return problem('Failed to get suggestion rules', 500, detail)
  }
}
