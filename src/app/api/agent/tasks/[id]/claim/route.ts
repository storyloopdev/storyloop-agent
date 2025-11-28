import { NextRequest, NextResponse } from 'next/server'
import { problem } from '@/lib/api/problem'
import { requireAgentAuth } from '@/lib/auth/agent-guards'
import { claimTask } from '@/lib/db/queries/agent-tasks'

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

    const { auth, error } = await requireAgentAuth(request)
    if (error) return error

    // Attempt to claim the task
    const claimedTask = await claimTask(id, auth.agent_id)

    if (!claimedTask) {
      return NextResponse.json({ claimed: false }, { status: 409 }) // Conflict - already claimed
    }

    // Map task_type to type for agent client compatibility (matches GET /tasks format)
    return NextResponse.json({
      claimed: true,
      task: {
        id: claimedTask.id,
        type: claimedTask.task_type,
        payload: claimedTask.payload || {},
        scheduled_at: claimedTask.scheduled_at,
        priority: claimedTask.priority,
      },
    })
  } catch (error) {
    console.error('Task claim error:', error)
    const detail = error instanceof Error ? error.message : undefined
    return problem('Failed to claim task', 500, detail)
  }
}