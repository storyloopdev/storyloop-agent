import { NextRequest, NextResponse } from 'next/server'
import { problem } from '@/lib/api/problem'
import { requireAgentAuth } from '@/lib/auth/agent-guards'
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

    const { auth, error } = await requireAgentAuth(request)
    if (error) return error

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
      auth.agent_id,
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
    const detail = error instanceof Error ? error.message : undefined
    return problem('Failed to mark task as failed', 500, detail)
  }
}