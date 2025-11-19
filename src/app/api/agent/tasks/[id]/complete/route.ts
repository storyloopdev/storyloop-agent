import { NextRequest, NextResponse } from 'next/server'
import { authenticateAgent } from '@/lib/db/queries/agent-keys'
import { completeTask, startTask } from '@/lib/db/queries/agent-tasks'
import type { CompleteTaskRequest } from '@/lib/db/types/agent.types'

/**
 * POST /api/agent/tasks/[id]/complete
 * Mark a task as completed with results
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

    // Parse request body
    const body = await request.json() as CompleteTaskRequest

    // Validate result
    if (!body.result || typeof body.result !== 'object') {
      return NextResponse.json(
        { error: 'Result object is required' },
        { status: 400 }
      )
    }

    // First, ensure the task is marked as running
    await startTask(id, authResult.agent_id)

    // Complete the task
    await completeTask(id, authResult.agent_id, body.result)

    return NextResponse.json({
      success: true,
      message: 'Task completed successfully',
    })
  } catch (error) {
    console.error('Task complete error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}