import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { agentManagementService } from '@/lib/services/agent-management.service'

/**
 * GET /api/admin/agents
 * Get agent dashboard for the workspace
 */
export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const session = await requireAuth()
    const workspaceId = await getCurrentWorkspaceId()

    if (!workspaceId) {
      return NextResponse.json(
        { error: 'No workspace selected' },
        { status: 400 }
      )
    }

    // Get agent dashboard data
    const dashboard = await agentManagementService.getAgentDashboard(workspaceId)

    return NextResponse.json(dashboard)
  } catch (error) {
    console.error('Agent dashboard error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}