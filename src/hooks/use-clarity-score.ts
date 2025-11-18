/**
 * useClarityScore Hook
 *
 * Manages clarity scoring for candidates in the review interface.
 * Handles automatic scoring, rescoring, and error states.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { useAction } from 'next-safe-action/hooks'
import type { ReviewCandidate } from '@shared/types'
import { ensureClarityScore, rescoreClarity } from '@/app/(app)/review/actions'

export interface UseClarityScoreOptions {
  enabled: boolean
  onScoreUpdate?: (candidate: ReviewCandidate) => void
  onError?: (error: string) => void
}

export interface UseClarityScoreReturn {
  isScoring: boolean
  isRescoring: boolean
  error: string | null
  rescore: () => void
  clearError: () => void
}

/**
 * Custom hook for managing clarity score for a candidate
 *
 * @param candidate - The candidate to score
 * @param options - Configuration options
 *
 * @example
 * ```tsx
 * const { isScoring, rescore, error } = useClarityScore(candidate, {
 *   enabled: clarityEnabled,
 *   onScoreUpdate: (updated) => setCandidate(updated)
 * })
 * ```
 */
export function useClarityScore(
  candidate: ReviewCandidate | null,
  options: UseClarityScoreOptions
): UseClarityScoreReturn {
  const { enabled, onScoreUpdate, onError } = options
  const [error, setError] = useState<string | null>(null)
  const clarityRequestIds = useRef<Set<string>>(new Set())

  // Rescore action
  const {
    execute: executeRescore,
    status: rescoreStatus,
  } = useAction(rescoreClarity, {
    onSuccess: ({ data }) => {
      if (data?.candidate) {
        setError(null)
        onScoreUpdate?.(data.candidate)
      }
    },
    onError: ({ error: actionError }) => {
      const errorMsg = actionError.serverError || 'Unable to rescore clarity. Please try again.'
      setError(errorMsg)
      onError?.(errorMsg)
    },
  })

  // Ensure clarity score action (automatic)
  const {
    execute: executeEnsureClarity,
    status: ensureStatus,
  } = useAction(ensureClarityScore, {
    onSuccess: ({ data, input }) => {
      if (data?.candidate) {
        onScoreUpdate?.(data.candidate)
      }

      if (data?.status === 'disabled') {
        setError('Clarity scoring is not configured.')
      } else {
        setError(null)
      }

      // Remove from tracking set
      const candidateId = input?.candidateId ?? data?.candidate?.id
      if (candidateId) {
        clarityRequestIds.current.delete(candidateId)
      }
    },
    onError: ({ error: actionError, input }) => {
      const errorMsg = actionError.serverError || 'Unable to score clarity. Please try again.'
      setError(errorMsg)
      onError?.(errorMsg)

      if (input?.candidateId) {
        clarityRequestIds.current.delete(input.candidateId)
      }
    },
  })

  // Rescore callback
  const rescore = useCallback(() => {
    if (!candidate) {
      return
    }
    setError(null)
    executeRescore({ candidateId: candidate.id })
  }, [candidate, executeRescore])

  // Clear error callback
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  // Automatic clarity scoring when candidate changes
  useEffect(() => {
    const candidateId = candidate?.id

    if (!enabled || !candidateId) {
      return
    }

    // Already scored
    if (candidate?.clarityReady) {
      clarityRequestIds.current.delete(candidateId)
      return
    }

    // Already requesting or in progress
    if (clarityRequestIds.current.has(candidateId) || ensureStatus === 'executing') {
      return
    }

    // Request clarity score
    clarityRequestIds.current.add(candidateId)
    executeEnsureClarity({ candidateId })
  }, [candidate?.id, candidate?.clarityReady, enabled, ensureStatus, executeEnsureClarity])

  const isRescoring = rescoreStatus === 'executing'
  const isScoring = enabled && !!candidate && (!candidate.clarityReady || ensureStatus === 'executing' || isRescoring)

  return {
    isScoring,
    isRescoring,
    error,
    rescore,
    clearError,
  }
}
