import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { getUserRoleInWorkspace } from '@/lib/db/queries/workspaces'
import { agentManagementService } from '@/lib/services/agent-management.service'

/**
 * POST /api/admin/agents/[id]/disable
 * Disable an agent (admin only)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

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
        { error: 'Only admins can disable agents' },
        { status: 403 }
      )
    }

    // Disable the agent
    await agentManagementService.setAgentEnabled(workspaceId, false)

    return NextResponse.json({
      success: true,
      message: 'Agent disabled successfully',
    })
  } catch (error) {
    console.error('Agent disable error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    )
  }
}