/**
 * useVote Hook
 *
 * Handles voting logic for work item review interface.
 * Manages vote submission and error handling.
 */

import { useCallback, useState, useTransition } from 'react'
import type { ReviewCandidate, VoteResolution } from '@shared/types'
import { voteYes, voteNo } from '@/app/(app)/(main)/review/actions'
import type { UserAchievement } from '@/lib/db/queries/analytics'

export interface VoteSuccessData {
  nextCandidate: ReviewCandidate | null
  pointsAwarded: number
  currentStreak: number
  newAchievements: UserAchievement[]
}

export interface UseVoteOptions {
  onVoteSuccess?: (data: VoteSuccessData) => void
  onVoteError?: (error: string) => void
}

export interface UseVoteReturn {
  vote: (candidateId: string, dynamicFieldId: string, resolution: VoteResolution) => Promise<void>
  isPending: boolean
  error: string | null
  clearError: () => void
}

/**
 * Custom hook for handling votes in the review interface
 *
 * @example
 * ```tsx
 * const { vote, isPending, error } = useVote({
 *   onVoteSuccess: (nextCandidate, points) => {
 *     setCandidate(nextCandidate)
 *   }
 * })
 *
 * // Vote YES
 * await vote(candidate.id, candidate.dynamicFieldId, 'YES')
 * ```
 */
export function useVote(options: UseVoteOptions = {}): UseVoteReturn {
  const { onVoteSuccess, onVoteError } = options
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const vote = useCallback(
    async (candidateId: string, dynamicFieldId: string, resolution: VoteResolution) => {
      if (isPending) {
        return
      }

      startTransition(async () => {
        try {
          const action = resolution === 'YES' ? voteYes : voteNo
          const response = await action({ candidateId, dynamicFieldId })

          if (response?.data) {
            setError(null)

            const nextCandidate = response.data.nextCandidate
            const pointsAwarded = response.data.pointsAwarded || 0
            const currentStreak = response.data.currentStreak || 0
            const newAchievements = response.data.newAchievements || []

            // Call success callback with all data
            onVoteSuccess?.({
              nextCandidate,
              pointsAwarded,
              currentStreak,
              newAchievements,
            })
          } else if (response?.serverError) {
            const errorMsg = response.serverError || 'Unable to capture your vote. Please try again.'
            setError(errorMsg)
            onVoteError?.(errorMsg)
          } else if (response?.validationErrors) {
            const errorMsg = 'Invalid vote data. Please try again.'
            setError(errorMsg)
            onVoteError?.(errorMsg)
          } else {
            const errorMsg = 'Unable to capture your vote. Please try again.'
            setError(errorMsg)
            onVoteError?.(errorMsg)
          }
        } catch (err) {
          console.error('Failed to submit vote', err)
          const errorMsg = 'Unable to capture your vote. Please try again.'
          setError(errorMsg)
          onVoteError?.(errorMsg)
        }
      })
    },
    [isPending, onVoteSuccess, onVoteError]
  )

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    vote,
    isPending,
    error,
    clearError,
  }
}
