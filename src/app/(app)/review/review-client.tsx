'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { toast } from 'sonner'
import { CheckCircle2 } from 'lucide-react'

import FieldSection from '@/components/field-section'
import VoteControls from '@/components/vote-controls'
import ContextPanel from '@/components/context-panel'
import { Card, CardContent } from '@/components/card'
import { registerKeyBindings } from '@/lib/a11y'
import type { ReviewCandidate, VoteResolution } from '@shared/types'
import type { MetadataFieldId } from '@shared/metadata'

import { ensureClarityScore, rescoreClarity, voteNo, voteYes } from './actions'

interface ReviewClientProps {
  initialCandidate: ReviewCandidate
  clarityEnabled: boolean
  metadataFields: MetadataFieldId[]
  approvalThreshold: number
}

export default function ReviewClient({ initialCandidate, clarityEnabled, metadataFields, approvalThreshold }: ReviewClientProps) {
  const [candidate, setCandidate] = useState<ReviewCandidate | null>(initialCandidate)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [clarityError, setClarityError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const clarityRequestIds = useRef<Set<string>>(new Set())

  useEffect(() => {
    startTransition(() => {
      setCandidate(initialCandidate)
      setErrorMessage(null)
      setClarityError(null)
      clarityRequestIds.current.clear()
    })
  }, [initialCandidate, startTransition])

  const handleVote = useCallback(
    (resolution: VoteResolution) => {
      if (!candidate) {
        return
      }

      if (isPending) {
        return
      }

      startTransition(async () => {
        try {
          const action = resolution === 'YES' ? voteYes : voteNo
          const response = await action({ candidateId: candidate.id, field: candidate.field })

          if (response?.data) {
            setErrorMessage(null)
            setCandidate(response.data.nextCandidate)

            // Show toast notification with points earned
            const pointsAwarded = response.data.pointsAwarded || 0
            if (pointsAwarded > 0) {
              toast.success(`+${pointsAwarded} points earned!`, {
                description: resolution === 'YES' ? 'Vote recorded: Clear' : 'Vote recorded: Needs revision',
              })
            }
          } else if (response?.serverError) {
            console.error('Server error:', response.serverError)
            setErrorMessage(response.serverError || 'Unable to capture your vote. Please try again.')
          } else if (response?.validationErrors) {
            console.error('Validation errors:', response.validationErrors)
            setErrorMessage('Invalid vote data. Please try again.')
          } else {
            console.error('Unexpected response structure:', response)
            setErrorMessage('Unable to capture your vote. Please try again.')
          }
        } catch (error) {
          console.error('Failed to submit vote', error)
          setErrorMessage('Unable to capture your vote. Please try again.')
        }
      })
    },
    [candidate, isPending],
  )

  const {
    execute: executeRescore,
    status: rescoreStatus,
  } = useAction(rescoreClarity, {
    onSuccess: ({ data }) => {
      if (data?.candidate) {
        setCandidate(data.candidate)
        setErrorMessage(null)
      }
    },
    onError: ({ error }) => {
      setErrorMessage(error.serverError || 'Unable to rescore clarity. Please try again.')
    },
  })

  const {
    execute: executeEnsureClarity,
    status: ensureStatus,
  } = useAction(ensureClarityScore, {
    onSuccess: ({ data, input }) => {
      if (data?.candidate) {
        setCandidate(data.candidate)
      }
      if (data?.status === 'disabled') {
        setClarityError('Clarity scoring is not configured.')
      } else {
        setClarityError(null)
      }
      const candidateId = input?.candidateId ?? data?.candidate?.id
      if (candidateId) {
        clarityRequestIds.current.delete(candidateId)
      }
    },
    onError: ({ error, input }) => {
      setClarityError(error.serverError || 'Unable to score clarity. Please try again.')
      if (input?.candidateId) {
        clarityRequestIds.current.delete(input.candidateId)
      }
    },
  })

  const handleRescore = useCallback(() => {
    if (!candidate) {
      return
    }
    setClarityError(null)
    executeRescore({ candidateId: candidate.id })
  }, [candidate, executeRescore])

  const isRescoring = rescoreStatus === 'executing'

  const isClarityScoring =
    clarityEnabled &&
    !!candidate &&
    (!candidate.clarityReady || ensureStatus === 'executing' || isRescoring)

  useEffect(() => {
    const candidateId = candidate?.id

    if (!clarityEnabled || !candidateId) {
      return
    }

    if (candidate?.clarityReady) {
      clarityRequestIds.current.delete(candidateId)
      return
    }

    if (clarityRequestIds.current.has(candidateId) || ensureStatus === 'executing') {
      return
    }

    clarityRequestIds.current.add(candidateId)
    executeEnsureClarity({ candidateId })
  }, [
    candidate?.id,
    candidate?.clarityReady,
    clarityEnabled,
    ensureStatus,
    executeEnsureClarity,
  ])

  useEffect(() => {
    if (!candidate) {
      return () => {}
    }

    return registerKeyBindings([
      {
        keys: ['arrowright'],
        handler: (event) => {
          event.preventDefault()
          handleVote('YES')
        },
      },
      {
        keys: ['arrowleft'],
        handler: (event) => {
          event.preventDefault()
          handleVote('NO')
        },
      },
    ])
  }, [candidate, handleVote])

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
                isLoadingNext={isPending}
                clarityEnabled={clarityEnabled}
                onRescore={clarityEnabled ? handleRescore : undefined}
                isRescoring={isRescoring}
                clarityReady={candidate.clarityReady}
                clarityError={clarityError}
                isClarityScoring={isClarityScoring}
              />
              {candidate.kind === 'AI_SUGGESTION' && (
                <div className="flex items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      {Array.from({ length: approvalThreshold }).map((_, i) => (
                        <CheckCircle2
                          key={i}
                          className={`h-5 w-5 ${
                            i < (candidate.approvalCount || 0)
                              ? 'fill-blue-600 text-blue-600'
                              : 'text-blue-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-sm font-medium text-blue-900">
                      {candidate.approvalCount || 0}/{approvalThreshold} approvals
                    </span>
                  </div>
                  <span className="text-xs text-blue-700">
                    AI-suggested improvement
                  </span>
                </div>
              )}
              <VoteControls
                isPending={isPending}
                onVote={handleVote}
                candidate={candidate}
                errorMessage={errorMessage}
                clarityEnabled={clarityEnabled}
                clarityReady={candidate.clarityReady}
                isClarityScoring={isClarityScoring}
                clarityError={clarityError}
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

