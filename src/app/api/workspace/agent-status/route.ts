import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { agentManagementService } from '@/lib/services/agent-management.service'
import { problem } from '@/lib/api/problem'

/**
 * GET /api/workspace/agent-status
 *
 * Polling endpoint for browser to check agent connection status.
 * Uses session auth (not API key auth like /api/agent/* routes).
 */
export async function GET() {
  try {
    // Check session auth
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return problem('Unauthorized', 401)
    }

    // Get workspace context
    const workspaceId = await getCurrentWorkspaceId()

    if (!workspaceId) {
      return problem('No workspace selected', 400)
    }

    // Get agent status
    const { status, lastHeartbeat, agent } = await agentManagementService.getAgentStatus(workspaceId)

    return NextResponse.json({
      status,
      lastHeartbeat,
      agentId: agent?.id ?? null,
      keyPrefix: agent?.key_prefix ?? null,
      keyCreatedAt: agent?.created_at ?? null,
    })
  } catch (error) {
    console.error('Agent status check error:', error)
    const detail = error instanceof Error ? error.message : undefined
    return problem('Failed to get agent status', 500, detail)
  }
}
