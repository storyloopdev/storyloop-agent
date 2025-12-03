'use server'

import { z } from 'zod'

import { authActionWithWorkspace } from '@/lib/actions'
import { getCandidateById, getNextCandidate } from '@shared/feed'
import { findCandidateById, updateCandidate } from '@/lib/db/queries/candidates'
import { createReviewAction } from '@/lib/db/queries/review-actions'
import { enqueueJob } from '@/lib/db/queries/background-jobs'
import { createVote, findVote } from '@/lib/db/queries/votes'
import { awardPoints } from '@/lib/db/queries/point-events'
import { updateUserStreak, checkAndAwardAchievements, type UserAchievement } from '@/lib/db/queries/analytics'
import { getAdoConfiguration } from '@/lib/db/queries/settings'
import { createComment } from '@/lib/db/queries/review-comments'
import { trackVoteEvent } from '@/lib/tinybird'
import { VoteSchema } from '@shared/validations/review'
import { suggestionService } from '@shared/services/suggestion.service'
import type { SuggestionReport } from '@shared/types'
import type { Json } from '@/lib/db/database.types'

const VoteYesSchema = VoteSchema.omit({ resolution: true })
const VoteNoSchema = VoteSchema.omit({ resolution: true })
const RescoreSchema = z.object({
  candidateId: z.string().min(1),
})
const EnsureSuggestionSchema = z.object({
  candidateId: z.string().min(1),
  force: z.boolean().optional(),
})

/**
 * Records a YES vote for a candidate
 */
export const voteYes = authActionWithWorkspace
  .schema(VoteYesSchema)
  .action(async ({ parsedInput: payload, ctx }) => {
    // Verify candidate exists and field matches
    const candidate = await findCandidateById(payload.candidateId, ctx.workspaceId)
    if (!candidate) {
      throw new Error('Candidate not found')
    }

    // Access dynamic_field_id using type assertion since generated types may not include it yet
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const candidateDynamicFieldId = (candidate as any).dynamic_field_id as string | undefined
    if (candidateDynamicFieldId !== payload.dynamicFieldId) {
      throw new Error('Field mismatch for candidate')
    }

    // Check if user has already voted on this candidate
    const existingVote = await findVote(payload.candidateId, ctx.userId, ctx.workspaceId)
    if (existingVote) {
      throw new Error('You have already voted on this candidate')
    }

    const suggestionReport = (candidate.suggestion_report as SuggestionReport | null) ?? null

    // Create vote record
    await createVote({
      candidate_id: payload.candidateId,
      resolution: 'YES',
      reviewer_id: ctx.userId,
    }, ctx.workspaceId)

    // Track analytics event (fire-and-forget)
    trackVoteEvent({
      workspace_id: ctx.workspaceId,
      user_id: ctx.userId,
      candidate_id: payload.candidateId,
      field_type: candidate.field,
      resolution: 'YES',
      suggestion_score: candidate.suggestion_score,
    })

    await createReviewAction({
      candidateId: payload.candidateId,
      reviewerId: ctx.userId,
      resolution: 'YES',
      suggestionScore: candidate.suggestion_score ?? undefined,
      suggestionReport: suggestionReport ?? undefined,
    }, ctx.workspaceId)

    // Award suggestion vote points
    const settings = await getAdoConfiguration(ctx.workspaceId)
    const suggestionVotePoints = settings?.suggestion_vote_points ?? 1

    const pointEvent = await awardPoints({
      userId: ctx.userId,
      pointValue: suggestionVotePoints,
      eventType: 'SUGGESTION_VOTE',
      sourceCandidateId: payload.candidateId,
      metadata: { dynamicFieldId: candidateDynamicFieldId, resolution: 'YES' },
    }, ctx.workspaceId)

    // Handle different candidate types
    if (candidate.kind === 'AI_SUGGESTION') {
      // AI suggestions require consensus - increment approval count
      const currentCount = candidate.approval_count ?? 0
      await updateCandidate(payload.candidateId, {
        approval_count: currentCount + 1,
      }, ctx.workspaceId)

      // Enqueue apply job
      await enqueueJob({
        jobType: 'APPLY',
        payload: { candidateId: payload.candidateId },
        workspaceId: ctx.workspaceId,
      })
    } else {
      // Regular candidates are accepted immediately
      await updateCandidate(payload.candidateId, {
        status: 'ACCEPTED',
      }, ctx.workspaceId)
    }

    // Update user streak and check achievements
    const streakData = await updateUserStreak(ctx.workspaceId, ctx.userId)
    const newAchievements = await checkAndAwardAchievements(ctx.workspaceId, ctx.userId)

    // Get next candidate (extract from discriminated union)
    const result = await getNextCandidate(ctx.workspaceId)
    const nextCandidate = result.status === 'success' ? result.candidate : null

    return {
      nextCandidate,
      pointsAwarded: pointEvent ? suggestionVotePoints : 0,
      currentStreak: streakData.current_streak,
      newAchievements: newAchievements as UserAchievement[],
    }
  })

/**
 * Records a NO vote for a candidate
 */
export const voteNo = authActionWithWorkspace
  .schema(VoteNoSchema)
  .action(async ({ parsedInput: payload, ctx }) => {
    // Verify candidate exists and field matches
    const candidate = await findCandidateById(payload.candidateId, ctx.workspaceId)
    if (!candidate) {
      throw new Error('Candidate not found')
    }

    // Access dynamic_field_id using type assertion since generated types may not include it yet
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const candidateDynamicFieldId = (candidate as any).dynamic_field_id as string | undefined
    if (candidateDynamicFieldId !== payload.dynamicFieldId) {
      throw new Error('Field mismatch for candidate')
    }

    // Check if user has already voted on this candidate
    const existingVote = await findVote(payload.candidateId, ctx.userId, ctx.workspaceId)
    if (existingVote) {
      throw new Error('You have already voted on this candidate')
    }

    const suggestionReport = (candidate.suggestion_report as SuggestionReport | null) ?? null

    // Create vote record
    await createVote({
      candidate_id: payload.candidateId,
      resolution: 'NO',
      reviewer_id: ctx.userId,
    }, ctx.workspaceId)

    // Track analytics event (fire-and-forget)
    trackVoteEvent({
      workspace_id: ctx.workspaceId,
      user_id: ctx.userId,
      candidate_id: payload.candidateId,
      field_type: candidate.field,
      resolution: 'NO',
      suggestion_score: candidate.suggestion_score,
    })

    // Update candidate status
    await updateCandidate(payload.candidateId, {
      status: 'NEEDS_REVISION',
    }, ctx.workspaceId)

    await createReviewAction({
      candidateId: payload.candidateId,
      reviewerId: ctx.userId,
      resolution: 'NO',
      suggestionScore: candidate.suggestion_score ?? undefined,
      suggestionReport: suggestionReport ?? undefined,
    }, ctx.workspaceId)

    // Award suggestion vote points
    const settings = await getAdoConfiguration(ctx.workspaceId)
    const suggestionVotePoints = settings?.suggestion_vote_points ?? 1

    const pointEvent = await awardPoints({
      userId: ctx.userId,
      pointValue: suggestionVotePoints,
      eventType: 'SUGGESTION_VOTE',
      sourceCandidateId: payload.candidateId,
      metadata: { dynamicFieldId: candidateDynamicFieldId, resolution: 'NO' },
    }, ctx.workspaceId)

    // Enqueue background job for suggestion generation
    // NO vote always triggers suggestion - whether first time or regeneration
    await enqueueJob({
      jobType: 'SUGGESTION',
      payload: {
        candidateId: candidate.id,
        triggeredBy: ctx.userId,
      },
      workspaceId: ctx.workspaceId,
    })

    // Update user streak and check achievements
    const streakData = await updateUserStreak(ctx.workspaceId, ctx.userId)
    const newAchievements = await checkAndAwardAchievements(ctx.workspaceId, ctx.userId)

    // Get next candidate (extract from discriminated union)
    const result = await getNextCandidate(ctx.workspaceId)
    const nextCandidate = result.status === 'success' ? result.candidate : null

    return {
      nextCandidate,
      pointsAwarded: pointEvent ? suggestionVotePoints : 0,
      currentStreak: streakData.current_streak,
      newAchievements: newAchievements as UserAchievement[],
    }
  })

export const ensureSuggestionScore = authActionWithWorkspace
  .schema(EnsureSuggestionSchema)
  .action(async ({ parsedInput, ctx }) => {
    const candidate = await findCandidateById(parsedInput.candidateId, ctx.workspaceId)
    if (!candidate) {
      throw new Error('Candidate not found')
    }

    try {
      const evaluation = await suggestionService.evaluate(
        {
          candidateId: parsedInput.candidateId,
          workspaceId: ctx.workspaceId,
        },
        { force: parsedInput.force },
      )

      if (evaluation.status === 'disabled') {
        const refreshed = await getCandidateById(candidate.id, ctx.workspaceId)
        return {
          status: 'disabled' as const,
          candidate: refreshed,
        }
      }

      if (evaluation.status === 'scored') {
        await updateCandidate(candidate.id, {
          suggestion_score: evaluation.report.suggestionScore,
          suggestion_hash: evaluation.hash,
          suggestion_report: evaluation.report as unknown as Json,
          suggestion_updated_at: evaluation.completedAt.toISOString(),
        }, ctx.workspaceId)
      }

      if (evaluation.status === 'scored' || evaluation.status === 'skipped') {
        const refreshed = await getCandidateById(candidate.id, ctx.workspaceId)
        return {
          status: evaluation.status,
          candidate: refreshed,
        }
      }

      throw new Error('Suggestion scoring did not return a result.')
    } catch (error) {
      console.error(`Failed to evaluate suggestion for candidate ${candidate.id}:`, error)
      throw new Error(
        error instanceof Error ? error.message : 'Unexpected error while scoring suggestion.',
      )
    }
  })

export const rescoreSuggestion = authActionWithWorkspace
  .schema(RescoreSchema)
  .action(async ({ parsedInput, ctx }) => {
    const candidate = await findCandidateById(parsedInput.candidateId, ctx.workspaceId)
    if (!candidate) {
      throw new Error('Candidate not found')
    }

    try {
      const evaluation = await suggestionService.evaluate(
        {
          candidateId: parsedInput.candidateId,
          workspaceId: ctx.workspaceId,
        },
        { force: true },
      )

      if (evaluation.status === 'disabled') {
        throw new Error('Suggestion scoring is not configured.')
      }

      if (evaluation.status !== 'scored') {
        throw new Error('Suggestion scoring did not return a result.')
      }

      await updateCandidate(candidate.id, {
        suggestion_score: evaluation.report.suggestionScore,
        suggestion_hash: evaluation.hash,
        suggestion_report: evaluation.report as unknown as Json,
        suggestion_updated_at: evaluation.completedAt.toISOString(),
      }, ctx.workspaceId)

      const refreshed = await getCandidateById(candidate.id, ctx.workspaceId)

      return {
        candidate: refreshed,
      }
    } catch (error) {
      console.error(`Failed to rescore suggestion for candidate ${candidate.id}:`, error)
      throw new Error(
        error instanceof Error ? error.message : 'Unexpected error while rescoring suggestion.',
      )
    }
  })

// ============================================================================
// COMMENTS
// ============================================================================

const AddCommentSchema = z.object({
  candidateId: z.string().min(1),
  dynamicFieldId: z.string().min(1),
  content: z.string().min(1, 'Comment cannot be empty').max(200, 'Comment must be 200 characters or less'),
})

/**
 * Add a comment to a candidate during review
 */
export const addComment = authActionWithWorkspace
  .schema(AddCommentSchema)
  .action(async ({ parsedInput: payload, ctx }) => {
    // Verify candidate exists
    const candidate = await findCandidateById(payload.candidateId, ctx.workspaceId)
    if (!candidate) {
      throw new Error('Candidate not found')
    }

    const comment = await createComment({
      candidate_id: payload.candidateId,
      content: payload.content.trim(),
      dynamic_field_id: payload.dynamicFieldId,
      author_id: ctx.userId,
    }, ctx.workspaceId)

    return { comment }
  })
