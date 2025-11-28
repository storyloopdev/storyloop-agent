import { NextRequest, NextResponse } from 'next/server'
import { problem } from '@/lib/api/problem'
import { requireAgentAuth } from '@/lib/auth/agent-guards'
import { updateCandidate, findCandidateById } from '@/lib/db/queries/candidates'
import type { SubmitSuggestionReportRequest } from '@/lib/db/types/agent.types'

/**
 * POST /api/agent/suggestion/report
 * Submit suggestion report from agent
 */
export async function POST(request: NextRequest) {
  try {
    const { auth, error } = await requireAgentAuth(request)
    if (error) return error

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
      auth.workspace_id
    )

    // If there are suggested improvements, create a suggestion candidate
    if (body.report.suggested_improvements) {
      const sourceCandidate = await findCandidateById(
        body.candidate_id,
        auth.workspace_id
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
    const detail = error instanceof Error ? error.message : undefined
    return problem('Failed to submit suggestion report', 500, detail)
  }
}