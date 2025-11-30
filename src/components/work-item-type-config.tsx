'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { Check, X, Search, Loader2, FileStack } from 'lucide-react'
import { useAction } from 'next-safe-action/hooks'

import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { InfoBox } from '@/components/info-box'
import { Text } from '@/components/typography/text'
import {
  createWorkItemTypeRule,
  hasTypeInRules,
  MIN_SEARCH_CHARS,
  MAX_SEARCH_RESULTS,
  type WorkItemTypeRule,
  type WorkItemTypeInfo,
} from '@shared/work-item-type-config'
import { BLUR_DELAY_MS } from '@shared/utils'
import { fetchWorkItemTypesAction } from '@/app/(app)/settings/actions'

// ============================================================================
// TYPES
// ============================================================================

interface WorkItemTypeConfigProps {
  /** Currently configured work item type rules */
  workItemTypeRules: WorkItemTypeRule[]
  /** Callback when rules change - parent handles saving */
  onRulesChange: (rules: WorkItemTypeRule[]) => void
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
 * WorkItemTypeConfig - Work Item Type Selection Component
 *
 * Sequential flow:
 * 1. User types to search/filter available work item types
 * 2. User selects a type → shows pending confirmation
 * 3. Confirm to add → appears in saved rules list
 */
export function WorkItemTypeConfig({
  workItemTypeRules,
  onRulesChange,
  isAdoConnected,
  disabled = false,
  isSaving = false,
  error: externalError,
}: WorkItemTypeConfigProps) {
  // Search state
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [availableTypes, setAvailableTypes] = useState<WorkItemTypeInfo[]>([])
  const [localError, setLocalError] = useState<string | null>(null)
  const [hasLoadedTypes, setHasLoadedTypes] = useState(false)

  // Ref to prevent duplicate fetch calls
  const hasFetchedRef = useRef(false)

  // Pending selection state (step 2 of sequential flow)
  const [pendingType, setPendingType] = useState<WorkItemTypeInfo | null>(null)

  // Server actions (fetch only - updates handled by parent)
  const { execute: executeFetchTypes, status: fetchStatus } = useAction(fetchWorkItemTypesAction, {
    onSuccess: ({ data }) => {
      if (data) {
        setAvailableTypes(data)
        setHasLoadedTypes(true)
      }
    },
    onError: ({ error }) => {
      setAvailableTypes([])
      setLocalError(error.serverError || 'Failed to fetch work item types')
    },
  })

  const isFetching = fetchStatus === 'executing'
  const error = externalError || localError

  // Fetch available types once when ADO is connected and search is focused
  useEffect(() => {
    if (isAdoConnected && isSearchFocused && !hasLoadedTypes && !hasFetchedRef.current) {
      hasFetchedRef.current = true
      executeFetchTypes()
    }
  }, [isAdoConnected, isSearchFocused, hasLoadedTypes, executeFetchTypes])

  // Filter types client-side based on search query and exclude already-selected
  const filteredTypes = useMemo(() => {
    const available = availableTypes.filter(
      (type) => !hasTypeInRules(type.name, workItemTypeRules)
    )
    if (!searchQuery.trim()) return available.slice(0, MAX_SEARCH_RESULTS)
    const query = searchQuery.toLowerCase()
    return available
      .filter(
        (type) =>
          type.name.toLowerCase().includes(query) ||
          (type.description?.toLowerCase().includes(query) ?? false)
      )
      .slice(0, MAX_SEARCH_RESULTS)
  }, [availableTypes, workItemTypeRules, searchQuery])

  // Step 1 → Step 2: User selects a type from search results
  const handleSelectType = useCallback((typeInfo: WorkItemTypeInfo) => {
    // Check for duplicates immediately
    if (hasTypeInRules(typeInfo.name, workItemTypeRules)) {
      setLocalError('This work item type is already added')
      return
    }
    setPendingType(typeInfo)
    setSearchQuery('')
    setIsSearchFocused(false)
    setLocalError(null)
  }, [workItemTypeRules])

  // Step 2: User cancels pending selection
  const handleCancelPending = useCallback(() => {
    setPendingType(null)
  }, [])

  // Step 2 → Complete: User confirms adding the rule
  const handleConfirmAdd = useCallback(() => {
    if (!pendingType) return

    const newRule = createWorkItemTypeRule(pendingType.name, workItemTypeRules)
    onRulesChange([...workItemTypeRules, newRule])

    // Reset local state
    setPendingType(null)
    setLocalError(null)
  }, [pendingType, workItemTypeRules, onRulesChange])

  // Remove an existing rule
  const handleRemoveRule = useCallback(
    (ruleId: string) => {
      onRulesChange(workItemTypeRules.filter((r) => r.id !== ruleId))
    },
    [workItemTypeRules, onRulesChange]
  )

  const showSearch = isAdoConnected && !pendingType
  const meetsMinChars = searchQuery.length >= MIN_SEARCH_CHARS
  const showResults = isSearchFocused && filteredTypes.length > 0 && !pendingType && hasLoadedTypes && meetsMinChars

  return (
    <div className="space-y-4">
      {/* ADO connection required warning */}
      {!isAdoConnected && (
        <InfoBox variant="warning" showIcon>
          Connect to Azure DevOps above to configure work item types.
        </InfoBox>
      )}

      {/* Step 1: Search input - shown when no pending selection */}
      {showSearch && (
        <div className="relative max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="work-item-type-search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => {
                setTimeout(() => setIsSearchFocused(false), BLUR_DELAY_MS)
              }}
              placeholder="Search work item types..."
              className="pl-10"
              disabled={disabled || isSaving}
              autoComplete="off"
            />
            {isFetching && (
              <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
            )}
          </div>

          {/* Helper text when query too short */}
          {searchQuery.length > 0 && searchQuery.length < MIN_SEARCH_CHARS && (
            <Text variant="help" className="mt-1">
              Type at least {MIN_SEARCH_CHARS} characters to search
            </Text>
          )}

          {/* Search results dropdown */}
          {showResults && (
            <div className="absolute top-full left-0 right-0 z-50 mt-1 max-h-64 overflow-auto rounded-md border bg-popover shadow-md">
              <ul className="py-1" role="listbox">
                {filteredTypes.map((typeInfo) => (
                  <li key={typeInfo.name}>
                    <button
                      type="button"
                      className="w-full px-3 py-2 text-left text-sm hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
                      onClick={() => handleSelectType(typeInfo)}
                      disabled={disabled || isSaving}
                    >
                      <div className="flex items-center gap-2">
                        <FileStack className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                          <Text variant="strong" as="div">{typeInfo.name}</Text>
                          {typeInfo.description && (
                            <Text variant="help" as="div" className="truncate">
                              {typeInfo.description}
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

          {/* Empty state when focused with min chars but no results */}
          {isSearchFocused && hasLoadedTypes && filteredTypes.length === 0 && !pendingType && meetsMinChars && (
            <div className="absolute top-full left-0 right-0 z-50 mt-1 rounded-md border bg-popover shadow-md px-3 py-2">
              <Text variant="secondary">
                {availableTypes.length === 0
                  ? 'No work item types available'
                  : 'No matching types found'}
              </Text>
            </div>
          )}
        </div>
      )}

      {/* Step 2: Pending confirmation row */}
      {pendingType && (
        <PendingTypeRow
          typeInfo={pendingType}
          onConfirm={handleConfirmAdd}
          onCancel={handleCancelPending}
          disabled={disabled || isSaving}
        />
      )}

      {/* Saved work item type rules list */}
      {workItemTypeRules.length > 0 && (
        <div className="space-y-2">
          {workItemTypeRules.map((rule) => (
            <WorkItemTypeRuleRow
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

interface PendingTypeRowProps {
  typeInfo: WorkItemTypeInfo
  onConfirm: () => void
  onCancel: () => void
  disabled?: boolean
}

function PendingTypeRow({
  typeInfo,
  onConfirm,
  onCancel,
  disabled,
}: PendingTypeRowProps) {
  return (
    <div className="flex items-center justify-between rounded-lg border bg-muted/50 px-3 py-2 max-w-md">
      <div className="flex items-center gap-3 min-w-0">
        <FileStack className="h-4 w-4 shrink-0 text-primary" />
        <div className="min-w-0">
          <Text variant="strong" as="div" className="truncate">{typeInfo.name}</Text>
          {typeInfo.description && (
            <Text variant="help" as="div" className="truncate">{typeInfo.description}</Text>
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
          aria-label="Add work item type"
        >
          <Check className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

interface WorkItemTypeRuleRowProps {
  rule: WorkItemTypeRule
  onRemove: () => void
  disabled?: boolean
}

function WorkItemTypeRuleRow({ rule, onRemove, disabled }: WorkItemTypeRuleRowProps) {
  return (
    <div className="flex items-center justify-between rounded-lg border bg-muted/50 px-3 py-2 max-w-md">
      <div className="flex items-center gap-3 min-w-0">
        <FileStack className="h-4 w-4 shrink-0 text-muted-foreground" />
        <Text variant="strong" as="div" className="truncate">{rule.name}</Text>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remove ${rule.name}`}
        className="shrink-0 ml-2"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  )
}
