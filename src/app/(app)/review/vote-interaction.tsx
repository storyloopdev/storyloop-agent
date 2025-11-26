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

'use client'

import { useCallback, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import VoteControls from './_components/vote-controls'
import { useVote, useReviewKeyboardShortcuts } from '@/hooks'
import type { ReviewCandidate } from '@shared/types'

interface VoteInteractionProps {
  candidate: ReviewCandidate
  suggestionEnabled: boolean
}

export function VoteInteraction({ candidate, suggestionEnabled }: VoteInteractionProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  // Vote handling
  const {
    vote,
    isPending: isVoting,
    error: voteError,
  } = useVote({
    onVoteSuccess: () => {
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
      vote(candidate.id, candidate.field, resolution)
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
    <VoteControls
      isPending={isVoting || isPending}
      onVote={handleVote}
      candidate={candidate}
      errorMessage={voteError}
      suggestionEnabled={suggestionEnabled}
      suggestionReady={candidate.suggestionReady}
      isSuggestionScoring={false}
      suggestionError={null}
    />
  )
}