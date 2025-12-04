'use client'

/**
 * VoteInteraction - Client Component
 *
 * Manages interactive voting functionality including state management,
 * keyboard shortcuts, and vote submission workflow.
 *
 * Must be client because:
 * - Uses useTransition for pending states
 * - Uses useRouter for navigation
 * - Handles keyboard events via custom hooks
 * - Manages vote submission interaction
 */

import { useCallback, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import VoteControls from './_components/vote-controls'
import { useVote, useReviewKeyboardShortcuts, type VoteSuccessData } from '@/hooks'
import { AchievementToastContainer } from './_components/achievement-toast'
import type { ReviewCandidate } from '@shared/types'
import type { UserAchievement } from '@/lib/db/queries/analytics'

interface VoteInteractionProps {
  candidate: ReviewCandidate
}

export function VoteInteraction({ candidate }: VoteInteractionProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [newAchievements, setNewAchievements] = useState<UserAchievement[]>([])

  // Vote handling
  const {
    vote,
    isPending: isVoting,
    error: voteError,
  } = useVote({
    onVoteSuccess: (data: VoteSuccessData) => {
      // Show new achievements
      if (data.newAchievements.length > 0) {
        setNewAchievements(data.newAchievements)
      }

      // Let server component refetch the next candidate
      startTransition(() => {
        router.refresh()
      })
    },
  })

  // Handle vote submission
  const handleVote = useCallback(
    (resolution: 'YES' | 'NO') => {
      if (!candidate || isVoting || isPending) {
        return
      }
      vote(candidate.id, candidate.dynamicFieldId, resolution)
    },
    [candidate, isVoting, isPending, vote]
  )

  // Keyboard shortcuts
  useReviewKeyboardShortcuts(
    () => handleVote('YES'),
    () => handleVote('NO'),
    !!candidate
  )

  return (
    <>
      <VoteControls
        isPending={isVoting || isPending}
        onVote={handleVote}
        candidate={candidate}
        errorMessage={voteError}
      />
      <AchievementToastContainer
        achievements={newAchievements}
        onAllDismissed={() => setNewAchievements([])}
      />
    </>
  )
}