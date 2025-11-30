'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { useAction } from 'next-safe-action/hooks'

type CachedResult<TData> = {
  data: TData
  timestamp: number
}

type UseCachedActionOptions = {
  /** Cache key for sessionStorage */
  cacheKey: string
}

/**
 * Wrapper around useAction that caches results in sessionStorage.
 * Used for health checks to avoid duplicate API calls during a session.
 *
 * @param action - The safe action to execute
 * @param options - Configuration including cache key
 */
export function useCachedAction<TData>(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  action: any,
  options: UseCachedActionOptions
) {
  const { cacheKey } = options
  const fullCacheKey = `storyloop:health:${cacheKey}`

  // Track if we've loaded from cache
  const hasLoadedCache = useRef(false)

  // Use the underlying action
  const {
    execute: originalExecute,
    status: originalStatus,
    result: originalResult,
    reset,
  } = useAction(action)

  // Local state to track cached status
  const [cachedResult, setCachedResult] = useState<CachedResult<TData> | null>(null)
  const [isFromCache, setIsFromCache] = useState(false)

  // Load from cache on mount (client-side only)
  // This intentionally sets state in an effect to hydrate from sessionStorage
  useEffect(() => {
    if (hasLoadedCache.current) return
    hasLoadedCache.current = true

    try {
      const cached = sessionStorage.getItem(fullCacheKey)
      if (cached) {
        const parsed = JSON.parse(cached) as CachedResult<TData>
        // eslint-disable-next-line react-hooks/set-state-in-effect -- Hydrating from external storage on mount
        setCachedResult(parsed)
        setIsFromCache(true)
      }
    } catch {
      // Ignore parse errors
    }
  }, [fullCacheKey])

  // Save to cache when action succeeds
  // This intentionally sets state in an effect to sync with sessionStorage after action completes
  useEffect(() => {
    if (originalStatus === 'hasSucceeded' && originalResult?.data) {
      const cacheEntry: CachedResult<TData> = {
        data: originalResult.data as TData,
        timestamp: Date.now(),
      }
      try {
        sessionStorage.setItem(fullCacheKey, JSON.stringify(cacheEntry))
      } catch {
        // Ignore storage errors
      }
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Syncing with external storage after action
      setCachedResult(cacheEntry)
      setIsFromCache(false)
    }
  }, [originalStatus, originalResult, fullCacheKey])

  // Execute: check cache first, then run action if not cached
  const execute = useCallback(() => {
    // If we have a cached result, don't re-execute
    if (cachedResult) {
      return
    }
    // Pass undefined for actions without input
    originalExecute(undefined as never)
  }, [cachedResult, originalExecute])

  // Force execute: bypass cache and run action
  const forceExecute = useCallback(() => {
    setCachedResult(null)
    setIsFromCache(false)
    try {
      sessionStorage.removeItem(fullCacheKey)
    } catch {
      // Ignore storage errors
    }
    // Pass undefined for actions without input
    originalExecute(undefined as never)
  }, [originalExecute, fullCacheKey])

  // Clear cache without executing
  const clearCache = useCallback(() => {
    setCachedResult(null)
    setIsFromCache(false)
    try {
      sessionStorage.removeItem(fullCacheKey)
    } catch {
      // Ignore storage errors
    }
    reset()
  }, [fullCacheKey, reset])

  // Determine effective status
  let status: typeof originalStatus
  if (cachedResult && isFromCache) {
    status = 'hasSucceeded'
  } else {
    status = originalStatus
  }

  // Determine effective result - typed properly
  const result: { data?: TData } = cachedResult
    ? { data: cachedResult.data }
    : { data: originalResult?.data as TData | undefined }

  return {
    execute,
    forceExecute,
    clearCache,
    status,
    result,
    isFromCache,
  }
}
