import { NextRequest, NextResponse } from 'next/server'
import { authenticateAgent } from '@/lib/db/queries/agent-keys'
import { getAgentConfigForApi } from '@/lib/db/queries/agent-configs'
import type { GetAgentConfigResponse } from '@/lib/db/types/agent.types'

/**
 * GET /api/agent/config
 * Get agent configuration for authenticated agent
 */
export async function GET(request: NextRequest) {
  try {
    // Get API key from Authorization header
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Authorization header required' },
        { status: 401 }
      )
    }

    const apiKey = authHeader.slice(7)

    // Authenticate the agent
    const authResult = await authenticateAgent(apiKey)

    if (!authResult) {
      return NextResponse.json(
        { error: 'Invalid or expired API key' },
        { status: 401 }
      )
    }

    if (!authResult.enabled) {
      return NextResponse.json(
        { error: 'Agent is disabled' },
        { status: 403 }
      )
    }

    // Get configuration for the workspace
    const config = await getAgentConfigForApi(authResult.workspace_id)

    if (!config) {
      // Return default config if none exists
      const defaultConfig: GetAgentConfigResponse = {
        poll_interval_ms: 30000,
        heartbeat_interval_ms: 60000,
        enabled_task_types: ['ado_sync', 'clarity_suggestion', 'consensus_evaluation'],
        max_concurrent_tasks: 1,
        limits: {
          max_ado_syncs_per_hour: 12,
          max_clarity_requests_per_hour: 60,
          max_openai_tokens_per_hour: 100000,
        },
        version: 'v1',
      }
      return NextResponse.json(defaultConfig)
    }

    return NextResponse.json(config)
  } catch (error) {
    console.error('Agent config error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}