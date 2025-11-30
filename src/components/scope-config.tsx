'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Check, X, Search, Loader2, FolderTree } from 'lucide-react'
import { useAction } from 'next-safe-action/hooks'

import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { InfoBox } from '@/components/info-box'
import { SegmentedControl } from '@/components/segmented-control'
import { Text } from '@/components/typography/text'
import {
  MIN_SEARCH_CHARS,
  SEARCH_DEBOUNCE_MS,
  DEFAULT_SCOPE_OPERATOR,
  SCOPE_OPERATORS,
  getPathDisplayName,
  getParentPath,
  getOperatorLabel,
  getOperatorDescription,
  createScopeRule,
  hasPathInRules,
  type AreaPathSearchResult,
  type ScopeRule,
  type ScopeOperator,
} from '@shared/scope-config'
import { BLUR_DELAY_MS } from '@shared/utils'
import { searchAreaPathsAction } from '@/app/(app)/settings/actions'

// ============================================================================
// CONSTANTS
// ============================================================================

/** Segmented control options for scope operator selection */
const OPERATOR_OPTIONS = SCOPE_OPERATORS.map((op) => ({
  value: op,
  label: op === 'UNDER' ? 'Under' : 'Equals',
}))

// ============================================================================
// TYPES
// ============================================================================

interface ScopeConfigProps {
  /** Currently configured scope rules */
  scopeRules: ScopeRule[]
  /** Callback when rules change - parent handles saving */
  onRulesChange: (rules: ScopeRule[]) => void
  /** Whether ADO connection is configured and working */
  isAdoConnected: boolean
  /** Whether the form is disabled */
  disabled?: boolean
  /** Whether a save operation is in progress */
  isSaving?: boolean
  /** Error message to display */
  error?: string | null
}

// ============================================================================
// COMPONENT
// ============================================================================

/**
 * ScopeConfig - Area Path Scope Rules Configuration Component
 *
 * Sequential flow:
 * 1. Full-width search for area paths
 * 2. Select a path → shows pending confirmation with operator choice
 * 3. Confirm to add → appears in saved rules list
 */
export function ScopeConfig({
  scopeRules,
  onRulesChange,
  isAdoConnected,
  disabled = false,
  isSaving = false,
  error: externalError,
}: ScopeConfigProps) {
  // Search state
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<AreaPathSearchResult[]>([])
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  // Pending selection state (step 2 of sequential flow)
  const [pendingPath, setPendingPath] = useState<AreaPathSearchResult | null>(null)
  const [pendingOperator, setPendingOperator] = useState<ScopeOperator>(DEFAULT_SCOPE_OPERATOR)

  // Track debounce timer
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Server actions (search only - updates handled by parent)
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

  const isSearching = searchStatus === 'executing'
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

  // Step 1 → Step 2: User selects a path from search
  const handleSelectPath = useCallback((result: AreaPathSearchResult) => {
    // Check for duplicates immediately
    if (hasPathInRules(result.path, scopeRules)) {
      setLocalError('This area path is already added')
      return
    }
    setPendingPath(result)
    setSearchQuery('')
    setSearchResults([])
    setIsSearchFocused(false)
    setLocalError(null)
  }, [scopeRules])

  // Step 2: User cancels pending selection
  const handleCancelPending = useCallback(() => {
    setPendingPath(null)
    setPendingOperator(DEFAULT_SCOPE_OPERATOR)
  }, [])

  // Step 2 → Complete: User confirms adding the rule
  const handleConfirmAdd = useCallback(() => {
    if (!pendingPath) return

    const newRule = createScopeRule(pendingPath.path, pendingOperator, scopeRules)
    onRulesChange([...scopeRules, newRule])

    // Reset local state
    setPendingPath(null)
    setSearchQuery('')
    setSearchResults([])
    setPendingOperator(DEFAULT_SCOPE_OPERATOR)
    setLocalError(null)
  }, [pendingPath, pendingOperator, scopeRules, onRulesChange])

  // Remove an existing rule
  const handleRemoveRule = useCallback(
    (ruleId: string) => {
      onRulesChange(scopeRules.filter((r) => r.id !== ruleId))
    },
    [scopeRules, onRulesChange]
  )

  const showResults = isSearchFocused && effectiveSearchResults.length > 0 && !pendingPath
  const showSearch = isAdoConnected && !pendingPath

  return (
    <div className="space-y-4">
      {/* ADO connection required warning */}
      {!isAdoConnected && (
        <InfoBox variant="warning" showIcon>
          Connect to Azure DevOps above to configure scope.
        </InfoBox>
      )}

      {/* Step 1: Search input - full width, shown when no pending selection */}
      {showSearch && (
        <div className="relative max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="scope-search"
              value={searchQuery}
              onChange={(e) => handleSearchQueryChange(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => {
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
                      <div className="flex items-center gap-2">
                        <FolderTree className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                          <Text variant="strong" as="span">{getPathDisplayName(result.path)}</Text>
                          {getParentPath(result.path) && (
                            <Text variant="help" as="span" className="ml-1.5">
                              in {getParentPath(result.path)}
                            </Text>
                          )}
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

      {/* Step 2: Pending confirmation row */}
      {pendingPath && (
        <PendingRuleRow
          path={pendingPath}
          operator={pendingOperator}
          onOperatorChange={setPendingOperator}
          onConfirm={handleConfirmAdd}
          onCancel={handleCancelPending}
          disabled={disabled || isSaving}
        />
      )}

      {/* Saved scope rules list */}
      {scopeRules.length > 0 && (
        <div className="space-y-2">
          {scopeRules.map((rule) => (
            <ScopeRuleRow
              key={rule.id}
              rule={rule}
              onRemove={() => handleRemoveRule(rule.id)}
              disabled={disabled || isSaving}
            />
          ))}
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

interface PendingRuleRowProps {
  path: AreaPathSearchResult
  operator: ScopeOperator
  onOperatorChange: (op: ScopeOperator) => void
  onConfirm: () => void
  onCancel: () => void
  disabled?: boolean
}

function PendingRuleRow({
  path,
  operator,
  onOperatorChange,
  onConfirm,
  onCancel,
  disabled,
}: PendingRuleRowProps) {
  const displayName = getPathDisplayName(path.path)
  const parentPath = getParentPath(path.path)

  return (
    <div className="space-y-3 max-w-md">
      {/* Main row - matches saved row styling */}
      <div className="flex items-center justify-between rounded-lg border bg-muted/50 px-3 py-2">
        <div className="flex items-center gap-3 min-w-0">
          <FolderTree className="h-4 w-4 shrink-0 text-primary" />
          <div className="min-w-0 truncate">
            <Text variant="strong" as="span">{displayName}</Text>
            {parentPath && (
              <Text variant="help" as="span" className="ml-1.5">in {parentPath}</Text>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0 ml-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onCancel}
            disabled={disabled}
            aria-label="Cancel"
          >
            <X className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onConfirm}
            disabled={disabled}
            aria-label="Add scope rule"
          >
            <Check className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Operator selection - pl-7 aligns with content after icon */}
      <div className="flex items-center gap-3 pl-7">
        <SegmentedControl
          options={OPERATOR_OPTIONS}
          value={operator}
          onChange={(value) => onOperatorChange(value as ScopeOperator)}
          disabled={disabled}
        />
        <Text variant="secondary" as="span">
          {getOperatorDescription(operator)}
        </Text>
      </div>
    </div>
  )
}

interface ScopeRuleRowProps {
  rule: ScopeRule
  onRemove: () => void
  disabled?: boolean
}

function ScopeRuleRow({ rule, onRemove, disabled }: ScopeRuleRowProps) {
  const displayName = getPathDisplayName(rule.path)
  const parentPath = getParentPath(rule.path)
  const operatorLabel = getOperatorLabel(rule.operator)

  return (
    <div className="flex items-center justify-between rounded-lg border bg-muted/50 px-3 py-2 max-w-md">
      <div className="flex items-center gap-3 min-w-0">
        <span className="flex h-5 shrink-0 items-center justify-center rounded bg-primary/10 px-1.5 text-xs font-medium text-primary">
          {operatorLabel}
        </span>
        <div className="min-w-0 truncate">
          <Text variant="strong" as="span">{displayName}</Text>
          {parentPath && (
            <Text variant="help" as="span" className="ml-1.5">in {parentPath}</Text>
          )}
        </div>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remove scope rule for ${displayName}`}
        className="shrink-0 ml-2"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  )
}
