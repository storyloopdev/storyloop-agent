import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { getUserRoleInWorkspace } from '@/lib/db/queries/workspaces'
import { agentManagementService } from '@/lib/services/agent-management.service'

/**
 * POST /api/admin/agents/register
 * Register a new agent for the workspace (admin only)
 */
export async function POST(request: NextRequest) {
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

    // Check if user is admin
    const role = await getUserRoleInWorkspace(session.user.id, workspaceId)
    if (role !== 'ADMIN' && role !== 'OWNER') {
      return NextResponse.json(
        { error: 'Only admins can register agents' },
        { status: 403 }
      )
    }

    // Parse request body
    const body = await request.json()
    const { name, expires_in_days } = body

    // Register the agent
    const result = await agentManagementService.registerNewAgent(
      workspaceId,
      session.user.id,
      name,
      expires_in_days
    )

    // Get installation instructions
    const instructions = agentManagementService.getInstallationInstructions(result.api_key)

    return NextResponse.json({
      ...result,
      installation: instructions,
    })
  } catch (error) {
    console.error('Agent registration error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}