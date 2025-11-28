import { NextRequest, NextResponse } from 'next/server'
import { problem } from '@/lib/api/problem'
import { requireAgentAuth } from '@/lib/auth/agent-guards'
import { listVotesForCandidate } from '@/lib/db/queries/votes'

/**
 * GET /api/agent/candidates/[id]/votes
 * Get votes for a candidate (for consensus evaluation)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const { auth, error } = await requireAgentAuth(request)
    if (error) return error

    // Fetch votes
    const votes = await listVotesForCandidate(id, auth.workspace_id)

    return NextResponse.json({
      votes,
      total: votes.length,
    })
  } catch (error) {
    console.error('Votes fetch error:', error)
    const detail = error instanceof Error ? error.message : undefined
    return problem('Failed to fetch votes', 500, detail)
  }
}