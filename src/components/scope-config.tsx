'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { X, Search, Loader2, FolderTree } from 'lucide-react'
import { useAction } from 'next-safe-action/hooks'

import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { InfoBox } from '@/components/info-box'
import { Text } from '@/components/typography/text'
import {
  MIN_SEARCH_CHARS,
  SEARCH_DEBOUNCE_MS,
  formatPathForDisplay,
  getPathDisplayName,
  type AreaPathSearchResult,
} from '@shared/scope-config'
import { BLUR_DELAY_MS } from '@shared/utils'
import { searchAreaPathsAction, updateScopeAction, clearScopeAction } from '@/app/(app)/settings/actions'

// ============================================================================
// TYPES
// ============================================================================

interface ScopeConfigProps {
  /** Currently selected scope path */
  selectedPath: string | null
  /** Whether ADO connection is configured and working */
  isAdoConnected: boolean
  /** Whether the form is disabled */
  disabled?: boolean
  /** Error message to display */
  error?: string | null
}

// ============================================================================
// COMPONENT
// ============================================================================

/**
 * ScopeConfig - Area Path Selection Component
 *
 * Allows users to search and select a single Azure DevOps area path
 * to scope the workspace's work item fetching.
 *
 * Must be client because:
 * - Uses useState for search query and results
 * - Uses useEffect for debounced search
 * - Handles user interactions (input, click)
 * - Uses useAction for server actions
 */
export function ScopeConfig({
  selectedPath,
  isAdoConnected,
  disabled = false,
  error: externalError,
}: ScopeConfigProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<AreaPathSearchResult[]>([])
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  // Track debounce timer
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Server actions
  const { execute: executeSearch, status: searchStatus } = useAction(searchAreaPathsAction, {
    onSuccess: ({ data }) => {
      if (data) {
        setSearchResults(data)
      }
    },
    onError: ({ error }) => {
      setSearchResults([])
      setLocalError(error.serverError || 'Failed to search area paths')
    },
  })

  // isSearching derived from action status
  const isSearching = searchStatus === 'executing'

  const { execute: executeUpdate, status: updateStatus } = useAction(updateScopeAction, {
    onSuccess: () => {
      setSearchQuery('')
      setSearchResults([])
      setLocalError(null)
    },
    onError: ({ error }) => {
      setLocalError(error.serverError || 'Failed to update scope')
    },
  })

  const { execute: executeClear, status: clearStatus } = useAction(clearScopeAction, {
    onSuccess: () => {
      setLocalError(null)
    },
    onError: ({ error }) => {
      setLocalError(error.serverError || 'Failed to clear scope')
    },
  })

  const isSaving = updateStatus === 'executing' || clearStatus === 'executing'
  const error = externalError || localError

  // Handle search query change with debouncing
  const handleSearchQueryChange = useCallback(
    (newQuery: string) => {
      setSearchQuery(newQuery)
      setLocalError(null)

      // Clear any existing timer
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
        debounceTimerRef.current = null
      }

      // Only search if ADO connected and query long enough
      if (isAdoConnected && newQuery.length >= MIN_SEARCH_CHARS) {
        debounceTimerRef.current = setTimeout(() => {
          executeSearch({ query: newQuery })
        }, SEARCH_DEBOUNCE_MS)
      }
    },
    [isAdoConnected, executeSearch]
  )

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [])

  // Derive effective results - show empty if query too short or ADO disconnected
  const effectiveSearchResults =
    isAdoConnected && searchQuery.length >= MIN_SEARCH_CHARS ? searchResults : []

  const handleSelectPath = useCallback(
    (result: AreaPathSearchResult) => {
      executeUpdate({ path: result.path })
    },
    [executeUpdate]
  )

  const handleClearPath = useCallback(() => {
    executeClear()
  }, [executeClear])

  const showResults = isSearchFocused && effectiveSearchResults.length > 0
  const hasSelectedPath = !!selectedPath

  return (
    <div className="space-y-4">
      {/* ADO connection required warning */}
      {!isAdoConnected && (
        <InfoBox variant="warning" showIcon>
          Connect to Azure DevOps above to configure scope.
        </InfoBox>
      )}

      {/* Selected path display */}
      {hasSelectedPath && (
        <SelectedScopeRow
          path={selectedPath}
          onRemove={handleClearPath}
          disabled={disabled || isSaving}
        />
      )}

      {/* Search input - only show when no path selected and ADO connected */}
      {!hasSelectedPath && isAdoConnected && (
        <div className="relative max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="scope-search"
              value={searchQuery}
              onChange={(e) => handleSearchQueryChange(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => {
                // Delay to allow click on results
                setTimeout(() => setIsSearchFocused(false), BLUR_DELAY_MS)
              }}
              placeholder="Search area paths..."
              className="pl-10"
              disabled={disabled || isSaving}
              autoComplete="off"
            />
            {isSearching && (
              <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
            )}
          </div>
          {searchQuery.length > 0 && searchQuery.length < MIN_SEARCH_CHARS && (
            <Text variant="help" className="mt-1">
              Type at least {MIN_SEARCH_CHARS} characters to search
            </Text>
          )}

          {/* Search results dropdown */}
          {showResults && (
            <div className="absolute top-full left-0 right-0 z-50 mt-1 max-h-64 overflow-auto rounded-md border bg-popover shadow-md">
              <ul className="py-1" role="listbox">
                {effectiveSearchResults.map((result) => (
                  <li key={result.path}>
                    <button
                      type="button"
                      className="w-full px-3 py-2 text-left text-sm hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
                      onClick={() => handleSelectPath(result)}
                      disabled={disabled || isSaving}
                    >
                      <div className="flex items-start gap-2">
                        <FolderTree className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                          <Text variant="strong" as="div">{result.name}</Text>
                          <Text variant="help" as="div" className="truncate">
                            {formatPathForDisplay(result.path)}
                          </Text>
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Error display */}
      {error && (
        <InfoBox variant="error" showIcon>
          {error}
        </InfoBox>
      )}
    </div>
  )
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

interface SelectedScopeRowProps {
  path: string
  onRemove: () => void
  disabled?: boolean
}

function SelectedScopeRow({ path, onRemove, disabled }: SelectedScopeRowProps) {
  const displayName = getPathDisplayName(path)
  const formattedPath = formatPathForDisplay(path)

  return (
    <div className="flex items-center justify-between rounded-lg border bg-muted/50 px-3 py-2 max-w-md">
      <div className="flex items-center gap-3 min-w-0">
        <FolderTree className="h-4 w-4 shrink-0 text-primary" />
        <div className="min-w-0">
          <Text variant="strong" as="div" className="truncate">{displayName}</Text>
          <Text variant="help" as="div" className="truncate">{formattedPath}</Text>
        </div>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remove ${displayName}`}
        className="shrink-0 ml-2"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  )
}
