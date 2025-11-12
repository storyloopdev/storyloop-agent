// @ts-nocheck - Using database adapter API
import { getSettings } from '@/lib/db/queries/settings'
import { createPointEvent } from '@/lib/db/queries/point-events'
import { db } from '../db'

export interface ConsensusJobPayload {
  candidateId: string
}

/**
 * Process consensus evaluation for AI suggestions
 * When enough approvals are reached, transition to APPROVED_SUGGESTION and award points
 */
export async function processConsensusEvaluation(
  payload: ConsensusJobPayload,
): Promise<{ success: boolean; message?: string; error?: string }> {
  const { candidateId } = payload

  const settings = await getSettings()
  if (!settings) {
    return { success: false, error: 'Settings not found' }
  }

  const threshold = settings.approval_threshold
  const suggestionPoints = settings.suggestion_points
  const firstApprovalBonus = settings.first_approval_bonus

  // Fetch candidate with YES votes
  const candidate = await db.candidate.findUnique({
    where: { id: candidateId },
    include: {
      votes: {
        where: {
          resolution: 'YES',
          reviewerId: { not: null },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  })

  if (!candidate) {
    return { success: false, error: 'Candidate not found' }
  }

  if (candidate.kind !== 'AI_SUGGESTION') {
    return { success: true, message: 'Not an AI suggestion' }
  }

  if (candidate.approvalReached) {
    return { success: true, message: 'Already approved' }
  }

  const approvals = candidate.votes.filter((v) => v.reviewerId)
  if (approvals.length < threshold) {
    return {
      success: true,
      message: `Not enough approvals: ${approvals.length}/${threshold}`,
    }
  }

  // Freeze approvals and award points (transaction for atomicity)
  try {
    await db.$transaction(async (tx) => {
      // Mark candidate as approved
      await tx.candidate.update({
        where: { id: candidateId },
        data: {
          kind: 'APPROVED_SUGGESTION',
          status: 'ACCEPTED',
          approvalReached: true,
        },
      })

      // Award points to all approvers
      for (const vote of approvals) {
        await createPointEvent({
          userId: vote.reviewerId!,
          pointValue: suggestionPoints,
          eventType: 'SUGGESTION_APPROVED',
          sourceCandidateId: candidateId,
        })
      }

      // Award first approver bonus
      const firstApprover = approvals[0]
      if (firstApprover && firstApprover.reviewerId) {
        await createPointEvent({
          userId: firstApprover.reviewerId,
          pointValue: firstApprovalBonus,
          eventType: 'FIRST_APPROVAL',
          sourceCandidateId: candidateId,
        })
      }
    })

    const totalPoints = approvals.length * suggestionPoints + firstApprovalBonus
    return {
      success: true,
      message: `Approved with ${approvals.length} votes, ${totalPoints} total points awarded`,
    }
  } catch (error) {
    console.error(`Consensus evaluation failed for ${candidateId}:`, error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Transaction failed',
    }
  }
}
