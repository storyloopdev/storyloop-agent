'use server'

import { z } from 'zod'

import { authActionWithOrg } from '@/lib/actions'
import { getCandidateById, getNextCandidate } from '@shared/feed'
import { findCandidateById, updateCandidate } from '@/lib/db/queries/candidates'
import { createReviewAction } from '@/lib/db/queries/review-actions'
import { enqueueJob } from '@/lib/db/queries/background-jobs'
import { createVote } from '@/lib/db/queries/votes'
import { awardPoints } from '@/lib/db/queries/point-events'
import { getAdoConfiguration } from '@/lib/db/queries/settings'
import { VoteSchema } from '@shared/validations/review'
import { clarityService } from '@shared/services/clarity.service'
import type { ClarityReport } from '@shared/types'
import type { Json } from '@/lib/db/database.types'

type CandidateStatus = 'PENDING' | 'ACCEPTED' | 'NEEDS_REVISION'
type BackgroundJobType = 'CLARITY_SUGGESTION' | 'ADO_SYNC' | 'CONSENSUS_EVALUATION'

const VoteYesSchema = VoteSchema.omit({ resolution: true })
const VoteNoSchema = VoteSchema.omit({ resolution: true })
const RescoreSchema = z.object({
  candidateId: z.string().min(1),
})
const EnsureClaritySchema = z.object({
  candidateId: z.string().min(1),
  force: z.boolean().optional(),
})

/**
 * Records a YES vote for a candidate
 */
export const voteYes = authActionWithOrg
  .schema(VoteYesSchema)
  .action(async ({ parsedInput: payload, ctx }) => {
    // Verify candidate exists and field matches
    const candidate = await findCandidateById(payload.candidateId, ctx.organizationId)
    if (!candidate) {
      throw new Error('Candidate not found')
    }

    if (candidate.field !== payload.field) {
      throw new Error('Field mismatch for candidate')
    }

    const clarityReport = (candidate.clarity_report as ClarityReport | null) ?? null

    // Create vote record
    await createVote({
      candidate_id: payload.candidateId,
      resolution: 'YES',
      reviewer_id: ctx.userId,
    }, ctx.organizationId)

    await createReviewAction({
      candidateId: payload.candidateId,
      reviewerId: ctx.userId,
      resolution: 'YES',
      clarityScore: candidate.clarity_score ?? undefined,
      clarityReport: clarityReport ?? undefined,
    }, ctx.organizationId)

    // Award clarity vote points
    const settings = await getAdoConfiguration(ctx.organizationId)
    const clarityVotePoints = settings?.clarity_vote_points ?? 1

    const pointEvent = await awardPoints({
      userId: ctx.userId,
      pointValue: clarityVotePoints,
      eventType: 'CLARITY_VOTE',
      sourceCandidateId: payload.candidateId,
      metadata: { field: candidate.field, resolution: 'YES' },
    }, ctx.organizationId)

    // Handle different candidate types
    if (candidate.kind === 'AI_SUGGESTION') {
      // AI suggestions require consensus - increment approval count
      const currentCount = candidate.approval_count ?? 0
      await updateCandidate(payload.candidateId, {
        approval_count: currentCount + 1,
      }, ctx.organizationId)

      // Enqueue consensus evaluation job
      await enqueueJob({
        jobType: 'CONSENSUS_EVALUATION',
        payload: { candidateId: payload.candidateId },
        organizationId: ctx.organizationId,
      })
    } else {
      // Regular candidates are accepted immediately
      await updateCandidate(payload.candidateId, {
        status: 'ACCEPTED',
      }, ctx.organizationId)
    }

    // Get next candidate
    const nextCandidate = await getNextCandidate(ctx.organizationId)

    return {
      nextCandidate,
      pointsAwarded: pointEvent ? clarityVotePoints : 0,
    }
  })

/**
 * Records a NO vote for a candidate
 */
export const voteNo = authActionWithOrg
  .schema(VoteNoSchema)
  .action(async ({ parsedInput: payload, ctx }) => {
    // Verify candidate exists and field matches
    const candidate = await findCandidateById(payload.candidateId, ctx.organizationId)
    if (!candidate) {
      throw new Error('Candidate not found')
    }

    if (candidate.field !== payload.field) {
      throw new Error('Field mismatch for candidate')
    }

    const clarityReport = (candidate.clarity_report as ClarityReport | null) ?? null

    // Create vote record
    await createVote({
      candidate_id: payload.candidateId,
      resolution: 'NO',
      reviewer_id: ctx.userId,
    }, ctx.organizationId)

    // Update candidate status
    await updateCandidate(payload.candidateId, {
      status: 'NEEDS_REVISION',
    }, ctx.organizationId)

    await createReviewAction({
      candidateId: payload.candidateId,
      reviewerId: ctx.userId,
      resolution: 'NO',
      clarityScore: candidate.clarity_score ?? undefined,
      clarityReport: clarityReport ?? undefined,
    }, ctx.organizationId)

    // Award clarity vote points
    const settings = await getAdoConfiguration(ctx.organizationId)
    const clarityVotePoints = settings?.clarity_vote_points ?? 1

    const pointEvent = await awardPoints({
      userId: ctx.userId,
      pointValue: clarityVotePoints,
      eventType: 'CLARITY_VOTE',
      sourceCandidateId: payload.candidateId,
      metadata: { field: candidate.field, resolution: 'NO' },
    }, ctx.organizationId)

    if (clarityReport) {
      // Enqueue background job for AI suggestion generation
      // Worker process will poll and process this job
      await enqueueJob({
        jobType: 'CLARITY_SUGGESTION',
        payload: {
          candidateId: candidate.id,
          triggeredBy: ctx.userId,
        },
        organizationId: ctx.organizationId,
      })
    }

    // Get next candidate
    const nextCandidate = await getNextCandidate(ctx.organizationId)

    return {
      nextCandidate,
      pointsAwarded: pointEvent ? clarityVotePoints : 0,
    }
  })

export const ensureClarityScore = authActionWithOrg
  .schema(EnsureClaritySchema)
  .action(async ({ parsedInput, ctx }) => {
    const candidate = await findCandidateById(parsedInput.candidateId, ctx.organizationId)
    if (!candidate) {
      throw new Error('Candidate not found')
    }

    try {
      const evaluation = await clarityService.evaluate(
        {
          candidateId: parsedInput.candidateId,
          organizationId: ctx.organizationId,
        },
        { force: parsedInput.force },
      )

      if (evaluation.status === 'disabled') {
        const refreshed = await getCandidateById(candidate.id, ctx.organizationId)
        return {
          status: 'disabled' as const,
          candidate: refreshed,
        }
      }

      if (evaluation.status === 'scored') {
        await updateCandidate(candidate.id, {
          clarity_score: evaluation.report.clarityScore,
          clarity_hash: evaluation.hash,
          clarity_report: evaluation.report as unknown as Json,
          clarity_updated_at: evaluation.completedAt.toISOString(),
        }, ctx.organizationId)
      }

      if (evaluation.status === 'scored' || evaluation.status === 'skipped') {
        const refreshed = await getCandidateById(candidate.id, ctx.organizationId)
        return {
          status: evaluation.status,
          candidate: refreshed,
        }
      }

      throw new Error('Clarity scoring did not return a result.')
    } catch (error) {
      console.error(`Failed to evaluate clarity for candidate ${candidate.id}:`, error)
      throw new Error(
        error instanceof Error ? error.message : 'Unexpected error while scoring clarity.',
      )
    }
  })

export const rescoreClarity = authActionWithOrg
  .schema(RescoreSchema)
  .action(async ({ parsedInput, ctx }) => {
    const candidate = await findCandidateById(parsedInput.candidateId, ctx.organizationId)
    if (!candidate) {
      throw new Error('Candidate not found')
    }

    try {
      const evaluation = await clarityService.evaluate(
        {
          candidateId: parsedInput.candidateId,
          organizationId: ctx.organizationId,
        },
        { force: true },
      )

      if (evaluation.status === 'disabled') {
        throw new Error('Clarity scoring is not configured.')
      }

      if (evaluation.status !== 'scored') {
        throw new Error('Clarity scoring did not return a result.')
      }

      await updateCandidate(candidate.id, {
        clarity_score: evaluation.report.clarityScore,
        clarity_hash: evaluation.hash,
        clarity_report: evaluation.report as unknown as Json,
        clarity_updated_at: evaluation.completedAt.toISOString(),
      }, ctx.organizationId)

      const refreshed = await getCandidateById(candidate.id, ctx.organizationId)

      return {
        candidate: refreshed,
      }
    } catch (error) {
      console.error(`Failed to rescore clarity for candidate ${candidate.id}:`, error)
      throw new Error(
        error instanceof Error ? error.message : 'Unexpected error while rescoring clarity.',
      )
    }
  })
