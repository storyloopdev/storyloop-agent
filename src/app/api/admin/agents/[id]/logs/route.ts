import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/guards'
import { searchAgentLogs, getAgentSignals } from '@/lib/db/queries/agent-signals'
import type { SignalCategory, SignalSeverity } from '@/lib/db/types/agent.types'

/**
 * GET /api/admin/agents/[id]/logs
 * Get agent logs for a workspace (admin only)
 *
 * Query parameters:
 * - limit: number of logs to return (default: 20, max: 100)
 * - offset: offset for pagination (default: 0)
 * - category: filter by category (event, log) - distinguishes events from application logs
 * - severity: filter by severity (debug, info, warn, error)
 * - search: search in log messages
 * - startDate: filter logs from this date
 * - endDate: filter logs until this date
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Require admin authentication
    const session = await requireAdmin()

    const { id: workspaceId } = await params
    if (!workspaceId) {
      return NextResponse.json(
        { error: 'Workspace ID is required' },
        { status: 400 }
      )
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100)
    const offset = parseInt(searchParams.get('offset') || '0')
    const category = searchParams.get('category') as SignalCategory | null
    const severity = searchParams.get('severity') as SignalSeverity | null
    const signalType = searchParams.get('signalType')  // From chip click
    const search = searchParams.get('search')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    // Build options for query
    const options: any = {
      limit,
      offset,
    }

    // Filter by category if specified
    if (category) {
      options.category = category
    }

    if (severity) {
      options.severity = severity
    }

    // Signal type filter from chip click
    if (signalType) {
      options.signalType = signalType
    }

    if (startDate) {
      options.start_date = new Date(startDate).toISOString()
    }

    if (endDate) {
      options.end_date = new Date(endDate).toISOString()
    }

    // Use search or regular query
    let logs
    let total
    let signalTypeFacets: Array<{ type: string; count: number }> = []

    if (search) {
      // Use search function for multi-field text search
      const result = await searchAgentLogs(workspaceId, search, options)
      logs = result.logs
      total = result.total
      signalTypeFacets = result.signalTypeFacets
    } else {
      // Use regular query with filters
      const result = await getAgentSignals(workspaceId, options)

      logs = result.signals
      total = result.total
    }

    // Format response
    return NextResponse.json({
      logs,
      total,
      signalTypeFacets,  // For Gmail-style chip generation
      page: Math.floor(offset / limit) + 1,
      pageSize: limit,
      totalPages: Math.ceil(total / limit),
    })
  } catch (error) {
    console.error('Failed to fetch agent logs:', error)

    // Check for specific error types
    if (error instanceof Error) {
      if (error.message.includes('unauthorized') || error.message.includes('Unauthorized')) {
        return NextResponse.json(
          { error: 'Unauthorized' },
          { status: 401 }
        )
      }
      if (error.message.includes('forbidden') || error.message.includes('admin')) {
        return NextResponse.json(
          { error: 'Admin access required' },
          { status: 403 }
        )
      }
    }

    return NextResponse.json(
      { error: 'Failed to fetch logs' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/admin/agents/[id]/logs/cleanup
 * Trigger log cleanup for a workspace (admin only)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Require admin authentication
    const session = await requireAdmin()

    const { id: workspaceId } = await params
    if (!workspaceId) {
      return NextResponse.json(
        { error: 'Workspace ID is required' },
        { status: 400 }
      )
    }

    // Get retention days from request body or use default
    const body = await request.json().catch(() => ({}))
    const retentionDays = body.retentionDays || 7

    // Import cleanup function
    const { cleanupOldSignals } = await import('@/lib/db/queries/agent-signals')

    // Run cleanup
    const deletedCount = await cleanupOldSignals(retentionDays)

    return NextResponse.json({
      success: true,
      deletedCount,
      message: `Deleted ${deletedCount} log entries older than ${retentionDays} days`,
    })
  } catch (error) {
    console.error('Failed to cleanup logs:', error)

    if (error instanceof Error) {
      if (error.message.includes('unauthorized') || error.message.includes('Unauthorized')) {
        return NextResponse.json(
          { error: 'Unauthorized' },
          { status: 401 }
        )
      }
      if (error.message.includes('forbidden') || error.message.includes('admin')) {
        return NextResponse.json(
          { error: 'Admin access required' },
          { status: 403 }
        )
      }
    }

    return NextResponse.json(
      { error: 'Failed to cleanup logs' },
      { status: 500 }
    )
  }
}