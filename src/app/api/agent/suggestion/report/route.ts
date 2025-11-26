import { NextRequest, NextResponse } from 'next/server'
import { authenticateAgent } from '@/lib/db/queries/agent-keys'
import { updateCandidate, findCandidateById } from '@/lib/db/queries/candidates'
import type { SubmitSuggestionReportRequest } from '@/lib/db/types/agent.types'

/**
 * POST /api/agent/suggestion/report
 * Submit suggestion report from agent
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
    const body = await request.json() as SubmitSuggestionReportRequest

    if (!body.candidate_id || !body.report) {
      return NextResponse.json(
        { error: 'candidate_id and report are required' },
        { status: 400 }
      )
    }

    // Update candidate with suggestion report
    await updateCandidate(
      body.candidate_id,
      {
        suggestion_score: body.report.suggestion_score,
        suggestion_hash: body.hash,
        suggestion_report: body.report,
        suggestion_updated_at: new Date().toISOString(),
      },
      authResult.workspace_id
    )

    // If there are suggested improvements, create a suggestion candidate
    if (body.report.suggested_improvements) {
      const sourceCandidate = await findCandidateById(
        body.candidate_id,
        authResult.workspace_id
      )

      if (sourceCandidate) {
        // Create AI suggestion candidate (would call createCandidate here)
        // For now, just log it
        console.log('Would create suggestion candidate for:', body.candidate_id)
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Suggestion report submitted successfully',
    })
  } catch (error) {
    console.error('Suggestion report submission error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}