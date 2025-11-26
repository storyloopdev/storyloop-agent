/**
 * ReviewWorkflow - Client Component
 *
 * Orchestrates the complete review workflow including vote handling,
 * keyboard shortcuts, and suggestion scoring.
 *
 * Must be client because:
 * - Uses useState for candidate state management
 * - Uses useTransition for pending states
 * - Handles keyboard events via custom hooks
 * - Manages interactive voting workflow
 */

'use client'

import { useCallback, useEffect, useState, useTransition } from 'react'

import FieldSection from './_components/field-section'
import VoteControls from './_components/vote-controls'
import ContextPanel from './_components/context-panel'
import { ApprovalIndicator } from './_components/approval-indicator'
import { Card, CardContent } from '@/components/card'
import type { ReviewCandidate } from '@shared/types'
import type { MetadataFieldId } from '@shared/metadata'

import { useVote, useReviewKeyboardShortcuts, useSuggestionScore } from '@/hooks'

interface ReviewWorkflowProps {
  initialCandidate: ReviewCandidate
  suggestionEnabled: boolean
  metadataFields: MetadataFieldId[]
  approvalThreshold: number
}

export default function ReviewWorkflow({
  initialCandidate,
  suggestionEnabled,
  metadataFields,
  approvalThreshold,
}: ReviewWorkflowProps) {
  const [candidate, setCandidate] = useState<ReviewCandidate | null>(initialCandidate)
  const [isPending, startTransition] = useTransition()

  // Update candidate when initialCandidate changes
  useEffect(() => {
    startTransition(() => {
      setCandidate(initialCandidate)
    })
  }, [initialCandidate])

  // Vote handling
  const {
    vote,
    isPending: isVoting,
    error: voteError,
  } = useVote({
    onVoteSuccess: (nextCandidate) => {
      setCandidate(nextCandidate)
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

  // Suggestion scoring
  const {
    isScoring: isSuggestionScoring,
    isRescoring,
    error: suggestionError,
    rescore: handleRescore,
  } = useSuggestionScore(candidate, {
    enabled: suggestionEnabled,
    onScoreUpdate: (updatedCandidate) => {
      setCandidate(updatedCandidate)
    },
  })

  // Keyboard shortcuts
  useReviewKeyboardShortcuts(
    () => handleVote('YES'),
    () => handleVote('NO'),
    !!candidate
  )

  // Empty state
  if (!candidate) {
    return (
      <div className="space-y-6 text-center">
        <h2 className="text-2xl font-semibold">Great work!</h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          There are no more work items in the queue right now.
        </p>
      </div>
    )
  }

  return (
    <>
      <div className="flex w-full flex-1 justify-center">
        <Card className="w-full max-w-2xl border-border/40 bg-white/95 backdrop-blur dark:bg-zinc-900/90">
          <CardContent className="p-8">
            <div className="space-y-10">
              <FieldSection
                candidate={candidate}
                isLoadingNext={isVoting || isPending}
                suggestionEnabled={suggestionEnabled}
                onRescore={suggestionEnabled ? handleRescore : undefined}
                isRescoring={isRescoring}
                suggestionReady={candidate.suggestionReady}
                suggestionError={suggestionError}
                isSuggestionScoring={isSuggestionScoring}
              />

              {candidate.kind === 'AI_SUGGESTION' && (
                <ApprovalIndicator
                  approvalCount={candidate.approvalCount || 0}
                  approvalThreshold={approvalThreshold}
                />
              )}

              <VoteControls
                isPending={isVoting || isPending}
                onVote={handleVote}
                candidate={candidate}
                errorMessage={voteError}
                suggestionEnabled={suggestionEnabled}
                suggestionReady={candidate.suggestionReady}
                isSuggestionScoring={isSuggestionScoring}
                suggestionError={suggestionError}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <aside className="w-full max-w-sm">
        <ContextPanel candidate={candidate} metadataFields={metadataFields} />
      </aside>
    </>
  )
}
