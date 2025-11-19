import { NextRequest, NextResponse } from 'next/server'
import { authenticateAgent } from '@/lib/db/queries/agent-keys'
import { getPendingTasks } from '@/lib/db/queries/agent-tasks'
import type { GetAgentTasksResponse } from '@/lib/db/types/agent.types'

/**
 * GET /api/agent/tasks
 * Get pending tasks for authenticated agent
 */
export async function GET(request: NextRequest) {
  try {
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

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '10', 10)

    // Get pending tasks for the workspace
    const tasks = await getPendingTasks(authResult.workspace_id, limit)

    const response: GetAgentTasksResponse = {
      tasks: tasks.map(task => ({
        id: task.id,
        type: task.task_type,
        payload: task.payload || {},
        scheduled_at: task.scheduled_at,
        priority: task.priority,
      })),
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Agent tasks error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}