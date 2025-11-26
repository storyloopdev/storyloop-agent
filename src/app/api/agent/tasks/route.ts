import { NextRequest, NextResponse } from 'next/server'
import { authenticateAgent } from '@/lib/db/queries/agent-keys'
import { getPendingTasks, createAgentTask, getTaskByUniqueKey } from '@/lib/db/queries/agent-tasks'
import { getAgentConfigForApi } from '@/lib/db/queries/agent-configs'
import type { GetAgentTasksResponse, CreateTaskRequest, CreateTaskResponse, AgentTaskType } from '@/lib/db/types/agent.types'

/**
 * GET /api/agent/tasks
 * Get pending tasks for authenticated agent
 * Supports config piggyback: pass ?config_version=xxx to check for config updates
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
    const clientConfigVersion = searchParams.get('config_version')

    // Get pending tasks for the workspace
    const tasks = await getPendingTasks(authResult.workspace_id, limit)

    // Config piggyback: only include config if version changed
    let config = null
    const serverConfig = await getAgentConfigForApi(authResult.workspace_id)

    if (serverConfig && serverConfig.version !== clientConfigVersion) {
      // Config changed or client has no version - send full config
      config = serverConfig
    }

    const response: GetAgentTasksResponse = {
      tasks: tasks.map(task => ({
        id: task.id,
        type: task.task_type,
        payload: task.payload || {},
        scheduled_at: task.scheduled_at,
        priority: task.priority,
      })),
      config,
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

// Priority mapping
const PRIORITY_MAP: Record<string, number> = {
  low: 1,
  normal: 5,
  high: 10,
}

/**
 * POST /api/agent/tasks
 * Create a new task (used by worker schedulers for scheduled task creation)
 * Returns 'already_pending' if a task with the same type already exists
 */
export async function POST(request: NextRequest) {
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

    // Parse request body
    const body: CreateTaskRequest = await request.json()

    if (!body.type) {
      return NextResponse.json(
        { error: 'Task type is required' },
        { status: 400 }
      )
    }

    // Validate task type
    const validTypes: AgentTaskType[] = ['fetcher', 'suggestion', 'apply', 'logger', 'maintain']
    if (!validTypes.includes(body.type)) {
      return NextResponse.json(
        { error: `Invalid task type. Must be one of: ${validTypes.join(', ')}` },
        { status: 400 }
      )
    }

    // Generate unique key for deduplication (workspace + task type)
    const uniqueKey = `${authResult.workspace_id}:${body.type}`

    // Check if task with same unique key already exists and is pending
    const existingTask = await getTaskByUniqueKey(uniqueKey)
    if (existingTask && (existingTask.status === 'PENDING' || existingTask.status === 'CLAIMED' || existingTask.status === 'RUNNING')) {
      const response: CreateTaskResponse = {
        task_id: existingTask.id,
        status: 'already_pending',
      }
      return NextResponse.json(response)
    }

    // Create the task
    const priority = PRIORITY_MAP[body.priority || 'normal'] || 5
    const task = await createAgentTask(
      authResult.workspace_id,
      body.type,
      body.payload || {},
      {
        priority,
        unique_key: uniqueKey,
      }
    )

    const response: CreateTaskResponse = {
      task_id: task.id,
      status: 'pending',
    }

    return NextResponse.json(response, { status: 201 })
  } catch (error) {
    console.error('Agent create task error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}