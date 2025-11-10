'use server'

import { BackgroundJobType, CandidateStatus, Prisma } from '@prisma/client'
import { z } from 'zod'

import { authAction } from '@/lib/actions'
import { getCandidateById, getNextCandidate } from '@shared/feed'
import { candidateRepository } from '@shared/repositories/candidate.repository'
import { reviewActionRepository } from '@shared/repositories/review-action.repository'
import { backgroundJobRepository } from '@shared/repositories/background-job.repository'
import { voteRepository } from '@shared/repositories/vote.repository'
import { pointEventRepository } from '@shared/repositories/point-event.repository'
import { setupRepository } from '@shared/repositories/setup.repository'
import { VoteSchema } from '@shared/validations/review'
import { clarityService } from '@shared/services/clarity.service'
import type { ClarityReport } from '@shared/types'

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
export const voteYes = authAction
  .schema(VoteYesSchema)
  .action(async ({ parsedInput: payload, ctx }) => {
    // Verify candidate exists and field matches
    const candidate = await candidateRepository.findById(payload.candidateId)
    if (!candidate) {
      throw new Error('Candidate not found')
    }

    if (candidate.field !== payload.field) {
      throw new Error('Field mismatch for candidate')
    }

    const clarityReport = (candidate.clarityReport as ClarityReport | null) ?? null

    // Create vote record
    await voteRepository.create({
      candidateId: payload.candidateId,
      resolution: 'YES',
      reviewerId: ctx.userId,
    })

    // Update candidate status (for non-suggestions)
    if (candidate.kind !== 'AI_SUGGESTION') {
      await candidateRepository.updateStatus(payload.candidateId, CandidateStatus.ACCEPTED)
    }

    await reviewActionRepository.create({
      candidateId: payload.candidateId,
      reviewerId: ctx.userId,
      resolution: 'YES',
      clarityScore: candidate.clarityScore ?? null,
      clarityReport: clarityReport
        ? (clarityReport as unknown as Prisma.InputJsonValue)
        : Prisma.JsonNull,
    })

    // Award clarity vote points
    const settings = await setupRepository.getConfiguration()
    const clarityVotePoints = settings?.clarityVotePoints ?? 1

    const pointEvent = await pointEventRepository.awardPoints({
      userId: ctx.userId,
      pointValue: clarityVotePoints,
      eventType: 'CLARITY_VOTE',
      sourceCandidateId: payload.candidateId,
      metadata: { field: candidate.field, resolution: 'YES' },
    })

    // If AI suggestion, increment approval count and enqueue consensus check
    if (candidate.kind === 'AI_SUGGESTION') {
      await candidateRepository.update(payload.candidateId, {
        approvalCount: { increment: 1 },
      })

      // Enqueue consensus evaluation job (idempotent via uniqueKey)
      await backgroundJobRepository.enqueueJob({
        type: BackgroundJobType.CONSENSUS_EVALUATION,
        payload: { candidateId: payload.candidateId },
        uniqueKey: `consensus:${payload.candidateId}`,
      })
    }

    // Get next candidate
    const nextCandidate = await getNextCandidate()

    return {
      nextCandidate,
      pointsAwarded: pointEvent ? clarityVotePoints : 0,
    }
  })

/**
 * Records a NO vote for a candidate
 */
export const voteNo = authAction
  .schema(VoteNoSchema)
  .action(async ({ parsedInput: payload, ctx }) => {
    // Verify candidate exists and field matches
    const candidate = await candidateRepository.findById(payload.candidateId)
    if (!candidate) {
      throw new Error('Candidate not found')
    }

    if (candidate.field !== payload.field) {
      throw new Error('Field mismatch for candidate')
    }

    const clarityReport = (candidate.clarityReport as ClarityReport | null) ?? null

    // Create vote record
    await voteRepository.create({
      candidateId: payload.candidateId,
      resolution: 'NO',
      reviewerId: ctx.userId,
    })

    // Update candidate status
    await candidateRepository.updateStatus(payload.candidateId, CandidateStatus.NEEDS_REVISION)

    await reviewActionRepository.create({
      candidateId: payload.candidateId,
      reviewerId: ctx.userId,
      resolution: 'NO',
      clarityScore: candidate.clarityScore ?? null,
      clarityReport: clarityReport
        ? (clarityReport as unknown as Prisma.InputJsonValue)
        : Prisma.JsonNull,
    })

    // Award clarity vote points
    const settings = await setupRepository.getConfiguration()
    const clarityVotePoints = settings?.clarityVotePoints ?? 1

    const pointEvent = await pointEventRepository.awardPoints({
      userId: ctx.userId,
      pointValue: clarityVotePoints,
      eventType: 'CLARITY_VOTE',
      sourceCandidateId: payload.candidateId,
      metadata: { field: candidate.field, resolution: 'NO' },
    })

    if (clarityReport) {
      // Enqueue background job for AI suggestion generation
      // Worker process will poll and process this job
      await backgroundJobRepository.enqueueJob({
        type: BackgroundJobType.CLARITY_SUGGESTION,
        payload: {
          candidateId: candidate.id,
          triggeredBy: ctx.userId,
        },
      })
    }

    // Get next candidate
    const nextCandidate = await getNextCandidate()

    return {
      nextCandidate,
      pointsAwarded: pointEvent ? clarityVotePoints : 0,
    }
  })

export const ensureClarityScore = authAction
  .schema(EnsureClaritySchema)
  .action(async ({ parsedInput }) => {
    const candidate = await candidateRepository.findById(parsedInput.candidateId)
    if (!candidate) {
      throw new Error('Candidate not found')
    }

    try {
      const evaluation = await clarityService.evaluate(
        {
          title: candidate.title,
          description: candidate.description,
          acceptanceCriteria: candidate.acceptanceCriteria,
          previousHash: candidate.clarityHash,
          previousReport: (candidate.clarityReport as ClarityReport | null) ?? null,
        },
        { force: parsedInput.force },
      )

      if (evaluation.status === 'disabled') {
        const refreshed = await getCandidateById(candidate.id)
        return {
          status: 'disabled' as const,
          candidate: refreshed,
        }
      }

      if (evaluation.status === 'scored') {
        await candidateRepository.update(candidate.id, {
          clarityScore: evaluation.report.clarityScore,
          clarityHash: evaluation.hash,
          clarityReport: evaluation.report as unknown as Prisma.InputJsonValue,
          clarityUpdatedAt: evaluation.completedAt,
        })
      }

      if (evaluation.status === 'scored' || evaluation.status === 'skipped') {
        const refreshed = await getCandidateById(candidate.id)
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

export const rescoreClarity = authAction
  .schema(RescoreSchema)
  .action(async ({ parsedInput }) => {
    const candidate = await candidateRepository.findById(parsedInput.candidateId)
    if (!candidate) {
      throw new Error('Candidate not found')
    }

    try {
      const evaluation = await clarityService.evaluate(
        {
          title: candidate.title,
          description: candidate.description,
          acceptanceCriteria: candidate.acceptanceCriteria,
          previousHash: candidate.clarityHash,
          previousReport: (candidate.clarityReport as ClarityReport | null) ?? null,
        },
        { force: true },
      )

      if (evaluation.status === 'disabled') {
        throw new Error('Clarity scoring is not configured.')
      }

      if (evaluation.status !== 'scored') {
        throw new Error('Clarity scoring did not return a result.')
      }

      await candidateRepository.update(candidate.id, {
        clarityScore: evaluation.report.clarityScore,
        clarityHash: evaluation.hash,
        clarityReport: evaluation.report as unknown as Prisma.InputJsonValue,
        clarityUpdatedAt: evaluation.completedAt,
      })

      const refreshed = await getCandidateById(candidate.id)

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
