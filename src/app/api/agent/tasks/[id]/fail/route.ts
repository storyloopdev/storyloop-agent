import { NextRequest, NextResponse } from 'next/server'
import { authenticateAgent } from '@/lib/db/queries/agent-keys'
import { failTask } from '@/lib/db/queries/agent-tasks'
import type { FailTaskRequest } from '@/lib/db/types/agent.types'

/**
 * POST /api/agent/tasks/[id]/fail
 * Mark a task as failed with error information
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
    const body = await request.json() as FailTaskRequest

    // Validate error message
    if (!body.error || typeof body.error !== 'string') {
      return NextResponse.json(
        { error: 'Error message is required' },
        { status: 400 }
      )
    }

    // Mark task as failed
    await failTask(
      id,
      authResult.agent_id,
      body.error,
      body.retryable !== false // Default to retryable
    )

    return NextResponse.json({
      success: true,
      message: body.retryable !== false
        ? 'Task failed and will be retried'
        : 'Task failed permanently',
    })
  } catch (error) {
    console.error('Task fail error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}