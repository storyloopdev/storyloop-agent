import { NextRequest, NextResponse } from 'next/server'
import { authenticateAgent } from '@/lib/db/queries/agent-keys'
import { updateCandidate, findCandidateById } from '@/lib/db/queries/candidates'
import { awardPoints } from '@/lib/db/queries/point-events'
import type { SubmitConsensusResultRequest } from '@/lib/db/types/agent.types'

/**
 * POST /api/agent/consensus/result
 * Submit consensus evaluation result from agent
 */
export async function POST(request: NextRequest) {
  try {
    // Authenticate agent
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Authorization header required' },
        { status: 401 }
      )
    }

    const apiKey = authHeader.slice(7)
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
    const body = await request.json() as SubmitConsensusResultRequest

    if (!body.candidate_id) {
      return NextResponse.json(
        { error: 'candidate_id is required' },
        { status: 400 }
      )
    }

    const candidate = await findCandidateById(
      body.candidate_id,
      authResult.workspace_id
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
        authResult.workspace_id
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
          authResult.workspace_id
        )
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Consensus result processed successfully',
    })
  } catch (error) {
    console.error('Consensus result error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}