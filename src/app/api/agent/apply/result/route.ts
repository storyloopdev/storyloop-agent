import { NextRequest, NextResponse } from 'next/server'
import { problem } from '@/lib/api/problem'
import { requireAgentAuth } from '@/lib/auth/agent-guards'
import { updateCandidate, findCandidateById } from '@/lib/db/queries/candidates'
import { awardPoints } from '@/lib/db/queries/point-events'
import type { SubmitApplyResultRequest } from '@/lib/db/types/agent.types'

/**
 * POST /api/agent/apply/result
 * Submit apply result from agent
 */
export async function POST(request: NextRequest) {
  try {
    const { auth, error } = await requireAgentAuth(request)
    if (error) return error

    // Parse request body
    const body = await request.json() as SubmitApplyResultRequest

    if (!body.candidate_id) {
      return NextResponse.json(
        { error: 'candidate_id is required' },
        { status: 400 }
      )
    }

    const candidate = await findCandidateById(
      body.candidate_id,
      auth.workspace_id
    )

    if (!candidate) {
      return NextResponse.json(
        { error: 'Candidate not found' },
        { status: 404 }
      )
    }

    // Only process if consensus was reached and not already processed
    if (body.consensus_reached && !candidate.approval_reached) {
      // Update candidate with consensus info
      await updateCandidate(
        body.candidate_id,
        {
          approval_count: body.approval_count,
          approval_reached: true,
          status: 'ACCEPTED',
        },
        auth.workspace_id
      )

      // Award points to yes voters
      const pointsPerVoter = 10 // Configurable per workspace
      for (const voterId of body.yes_voters) {
        await awardPoints(
          {
            userId: voterId,
            eventType: 'SUGGESTION_APPROVED',
            pointValue: pointsPerVoter,
            sourceCandidateId: body.candidate_id,
            metadata: null,
          },
          auth.workspace_id
        )
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Apply result processed successfully',
    })
  } catch (error) {
    console.error('Apply result error:', error)
    const detail = error instanceof Error ? error.message : undefined
    return problem('Failed to process apply result', 500, detail)
  }
}