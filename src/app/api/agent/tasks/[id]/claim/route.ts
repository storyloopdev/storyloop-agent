import { NextRequest, NextResponse } from 'next/server'
import { authenticateAgent } from '@/lib/db/queries/agent-keys'
import { claimTask } from '@/lib/db/queries/agent-tasks'
import type { ClaimTaskResponse } from '@/lib/db/types/agent.types'

/**
 * POST /api/agent/tasks/[id]/claim
 * Atomically claim a task for processing
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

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

    // Attempt to claim the task
    const claimedTask = await claimTask(id, authResult.agent_id)

    const response: ClaimTaskResponse = {
      claimed: claimedTask !== null,
      task: claimedTask || undefined,
    }

    if (!claimedTask) {
      return NextResponse.json(response, { status: 409 }) // Conflict - already claimed
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Task claim error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}