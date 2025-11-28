import { NextRequest, NextResponse } from 'next/server'
import { problem } from '@/lib/api/problem'
import { requireAgentAuth } from '@/lib/auth/agent-guards'
import { findCandidateById } from '@/lib/db/queries/candidates'

/**
 * GET /api/agent/candidates/[id]
 * Get a candidate by ID (for agent tasks)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const { auth, error } = await requireAgentAuth(request)
    if (error) return error

    // Fetch candidate
    const candidate = await findCandidateById(id, auth.workspace_id)

    if (!candidate) {
      return NextResponse.json(
        { error: 'Candidate not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(candidate)
  } catch (error) {
    console.error('Candidate fetch error:', error)
    const detail = error instanceof Error ? error.message : undefined
    return problem('Failed to fetch candidate', 500, detail)
  }
}