/**
 * useSuggestionScore Hook
 *
 * Manages suggestion scoring for candidates in the review interface.
 * Handles automatic scoring, rescoring, and error states.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { useAction } from 'next-safe-action/hooks'
import type { ReviewCandidate } from '@shared/types'
import { ensureSuggestionScore, rescoreSuggestion } from '@/app/(app)/(main)/review/actions'

export interface UseSuggestionScoreOptions {
  enabled: boolean
  onScoreUpdate?: (candidate: ReviewCandidate) => void
  onError?: (error: string) => void
}

export interface UseSuggestionScoreReturn {
  isScoring: boolean
  isRescoring: boolean
  error: string | null
  rescore: () => void
  clearError: () => void
}

/**
 * Custom hook for managing suggestion score for a candidate
 *
 * @param candidate - The candidate to score
 * @param options - Configuration options
 *
 * @example
 * ```tsx
 * const { isScoring, rescore, error } = useSuggestionScore(candidate, {
 *   enabled: suggestionEnabled,
 *   onScoreUpdate: (updated) => setCandidate(updated)
 * })
 * ```
 */
export function useSuggestionScore(
  candidate: ReviewCandidate | null,
  options: UseSuggestionScoreOptions
): UseSuggestionScoreReturn {
  const { enabled, onScoreUpdate, onError } = options
  const [error, setError] = useState<string | null>(null)
  const suggestionRequestIds = useRef<Set<string>>(new Set())

  // Rescore action
  const {
    execute: executeRescore,
    status: rescoreStatus,
  } = useAction(rescoreSuggestion, {
    onSuccess: ({ data }) => {
      if (data?.candidate) {
        setError(null)
        onScoreUpdate?.(data.candidate)
      }
    },
    onError: ({ error: actionError }) => {
      const errorMsg = actionError.serverError || 'Unable to rescore suggestion. Please try again.'
      setError(errorMsg)
      onError?.(errorMsg)
    },
  })

  // Ensure suggestion score action (automatic)
  const {
    execute: executeEnsureSuggestion,
    status: ensureStatus,
  } = useAction(ensureSuggestionScore, {
    onSuccess: ({ data, input }) => {
      if (data?.candidate) {
        onScoreUpdate?.(data.candidate)
      }

      if (data?.status === 'disabled') {
        setError('Suggestion scoring is not configured.')
      } else {
        setError(null)
      }

      // Remove from tracking set
      const candidateId = input?.candidateId ?? data?.candidate?.id
      if (candidateId) {
        suggestionRequestIds.current.delete(candidateId)
      }
    },
    onError: ({ error: actionError, input }) => {
      const errorMsg = actionError.serverError || 'Unable to score suggestion. Please try again.'
      setError(errorMsg)
      onError?.(errorMsg)

      if (input?.candidateId) {
        suggestionRequestIds.current.delete(input.candidateId)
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

  // Automatic suggestion scoring when candidate changes
  useEffect(() => {
    const candidateId = candidate?.id

    if (!enabled || !candidateId) {
      return
    }

    // Already scored
    if (candidate?.suggestionReady) {
      suggestionRequestIds.current.delete(candidateId)
      return
    }

    // Already requesting or in progress
    if (suggestionRequestIds.current.has(candidateId) || ensureStatus === 'executing') {
      return
    }

    // Request suggestion score
    suggestionRequestIds.current.add(candidateId)
    executeEnsureSuggestion({ candidateId })
  }, [candidate?.id, candidate?.suggestionReady, enabled, ensureStatus, executeEnsureSuggestion])

  const isRescoring = rescoreStatus === 'executing'
  const isScoring = enabled && !!candidate && (!candidate.suggestionReady || ensureStatus === 'executing' || isRescoring)

  return {
    isScoring,
    isRescoring,
    error,
    rescore,
    clearError,
  }
}
