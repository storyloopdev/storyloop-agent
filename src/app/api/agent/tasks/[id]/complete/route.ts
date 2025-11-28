import { NextRequest, NextResponse } from 'next/server'
import { problem } from '@/lib/api/problem'
import { requireAgentAuth } from '@/lib/auth/agent-guards'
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

    const { auth, error } = await requireAgentAuth(request)
    if (error) return error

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
    await startTask(id, auth.agent_id)

    // Complete the task
    await completeTask(id, auth.agent_id, body.result)

    return NextResponse.json({
      success: true,
      message: 'Task completed successfully',
    })
  } catch (error) {
    console.error('Task complete error:', error)
    const detail = error instanceof Error ? error.message : undefined
    return problem('Failed to complete task', 500, detail)
  }
}