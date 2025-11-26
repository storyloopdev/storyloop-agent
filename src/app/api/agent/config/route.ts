import { NextRequest, NextResponse } from 'next/server'
import { authenticateAgent } from '@/lib/db/queries/agent-keys'
import { getAgentConfigForApi } from '@/lib/db/queries/agent-configs'
import { getRecommendedVersion, shouldAgentUpdate } from '@/lib/db/queries/agent-versions'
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

    // Authenticate via O(1) SHA-256 hash lookup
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

    // Get recommended version info
    const recommendedVersion = await getRecommendedVersion()
    const versionInfo = recommendedVersion
      ? {
          recommended_version: recommendedVersion.version,
          download_url: recommendedVersion.binary_url,
          checksum_sha256: recommendedVersion.checksum_sha256,
          release_notes: recommendedVersion.release_notes,
          is_required: recommendedVersion.rollout?.is_required || false,
          should_update: shouldAgentUpdate(
            authResult.agent_id,
            recommendedVersion.rollout?.rollout_percentage || 0
          ),
        }
      : null

    if (!config) {
      // getAgentConfigForApi returns defaults when config is null
      // This shouldn't happen but just in case
      return NextResponse.json({
        heartbeat_interval_ms: 60000,
        task_poll_interval_ms: 300000,  // 5 minutes
        max_concurrent_tasks: 1,
        workers: {
          fetcher: { enabled: true, schedule_interval_ms: 28800000 },       // 8 hours
          suggestion: { enabled: true },
          apply: { enabled: true },
          logger: { enabled: false, log_level: 'info', schedule_interval_ms: 30000 },  // 30 seconds
          maintain: { enabled: false, retention_days: 7, schedule_interval_ms: 21600000 },  // 6 hours
        },
        limits: {
          max_fetcher_requests_per_hour: 12,
          max_suggestion_requests_per_hour: 60,
          max_openai_tokens_per_hour: 100000,
        },
        version: 'v1',
        version_info: versionInfo,
      })
    }

    // Return config with version info
    return NextResponse.json({
      ...config,
      version_info: versionInfo,
    })
  } catch (error) {
    console.error('Agent config error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}