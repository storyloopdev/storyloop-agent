import { NextRequest, NextResponse } from 'next/server'
import { problem } from '@/lib/api/problem'
import { requireAgentAuth } from '@/lib/auth/agent-guards'
import { getAgentConfigForApi } from '@/lib/db/queries/agent-configs'
import { getRecommendedVersion, shouldAgentUpdate } from '@/lib/db/queries/agent-versions'
import { serviceHealthService } from '@shared/services/service-health.service'

/**
 * GET /api/agent/config
 * Get agent configuration for authenticated agent
 */
export async function GET(request: NextRequest) {
  try {
    const { auth, error } = await requireAgentAuth(request)
    if (error) return error

    // Get configuration and service health for the workspace in parallel
    const [config, serviceHealth, recommendedVersion] = await Promise.all([
      getAgentConfigForApi(auth.workspace_id),
      serviceHealthService.getWorkspaceHealth(auth.workspace_id),
      getRecommendedVersion(),
    ])
    const versionInfo = recommendedVersion
      ? {
          recommended_version: recommendedVersion.version,
          download_url: recommendedVersion.binary_url,
          checksum_sha256: recommendedVersion.checksum_sha256,
          release_notes: recommendedVersion.release_notes,
          is_required: recommendedVersion.rollout?.is_required || false,
          should_update: shouldAgentUpdate(
            auth.agent_id,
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
        service_health: serviceHealth,
      })
    }

    // Return config with version info and service health
    return NextResponse.json({
      ...config,
      version_info: versionInfo,
      service_health: serviceHealth,
    })
  } catch (error) {
    console.error('Agent config error:', error)
    const detail = error instanceof Error ? error.message : undefined
    return problem('Failed to get config', 500, detail)
  }
}