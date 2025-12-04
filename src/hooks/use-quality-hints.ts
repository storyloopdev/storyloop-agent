import { useState, useEffect, useCallback, useRef } from 'react'
import type { FieldType } from '@/lib/db/queries/analytics'

interface QualityPattern {
  type: string
  confidence: number
  matches: string[]
}

interface QualityHintsResult {
  patterns: QualityPattern[]
  hints: string[]
  workspaceContext: {
    commonPatterns: Array<{
      pattern_type: string
      pattern_name: string
      occurrence_count: number
    }>
  } | null
}

interface UseQualityHintsOptions {
  content: string | null
  fieldType: FieldType | null
  workspaceId?: string
  debounceMs?: number
  enabled?: boolean
}

interface UseQualityHintsReturn {
  patterns: QualityPattern[]
  hints: string[]
  isLoading: boolean
  error: string | null
  hasIssues: boolean
  highestConfidence: number
}

/**
 * Hook for analyzing content quality and getting hints
 */
export function useQualityHints(options: UseQualityHintsOptions): UseQualityHintsReturn {
  const {
    content,
    fieldType,
    workspaceId,
    debounceMs = 500,
    enabled = true,
  } = options

  const [patterns, setPatterns] = useState<QualityPattern[]>([])
  const [hints, setHints] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const abortControllerRef = useRef<AbortController | null>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  const fetchHints = useCallback(async (text: string, field: FieldType) => {
    // Cancel any in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    abortControllerRef.current = new AbortController()

    try {
      setIsLoading(true)
      setError(null)

      const params = new URLSearchParams({
        content: text,
        fieldType: field,
      })

      if (workspaceId) {
        params.set('workspaceId', workspaceId)
      }

      const response = await fetch(`/api/analytics/quality-hints?${params}`, {
        signal: abortControllerRef.current.signal,
      })

      if (!response.ok) {
        throw new Error('Failed to fetch quality hints')
      }

      const data: QualityHintsResult = await response.json()

      setPatterns(data.patterns)
      setHints(data.hints)
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        // Request was cancelled, ignore
        return
      }
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setIsLoading(false)
    }
  }, [workspaceId])

  useEffect(() => {
    // Clear previous timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    // Reset if disabled or missing required params
    if (!enabled || !content || !fieldType || content.length < 10) {
      setPatterns([])
      setHints([])
      return
    }

    // Debounce the API call
    timeoutRef.current = setTimeout(() => {
      fetchHints(content, fieldType)
    }, debounceMs)

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [content, fieldType, enabled, debounceMs, fetchHints])

  const hasIssues = patterns.length > 0
  const highestConfidence = patterns.reduce(
    (max, p) => Math.max(max, p.confidence),
    0
  )

  return {
    patterns,
    hints,
    isLoading,
    error,
    hasIssues,
    highestConfidence,
  }
}
