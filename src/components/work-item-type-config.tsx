'use client'

import { useState, useEffect, useCallback } from 'react'
import { Check, X, ChevronDown, Loader2, FileType2 } from 'lucide-react'
import { useAction } from 'next-safe-action/hooks'

import { Button } from '@/components/button'
import { InfoBox } from '@/components/info-box'
import { Text } from '@/components/typography/text'
import {
  createWorkItemTypeRule,
  hasTypeInRules,
  type WorkItemTypeRule,
  type WorkItemTypeInfo,
} from '@shared/work-item-type-config'
import { BLUR_DELAY_MS } from '@shared/utils'
import { fetchWorkItemTypesAction, updateWorkItemTypeRulesAction } from '@/app/(app)/settings/actions'

// ============================================================================
// TYPES
// ============================================================================

interface WorkItemTypeConfigProps {
  /** Currently configured work item type rules */
  workItemTypeRules: WorkItemTypeRule[]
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
 * WorkItemTypeConfig - Work Item Type Selection Component
 *
 * Sequential flow:
 * 1. User clicks dropdown to see available work item types
 * 2. User selects a type → shows pending confirmation
 * 3. Confirm to add → appears in saved rules list
 */
export function WorkItemTypeConfig({
  workItemTypeRules,
  isAdoConnected,
  disabled = false,
  error: externalError,
}: WorkItemTypeConfigProps) {
  // Dropdown state
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [availableTypes, setAvailableTypes] = useState<WorkItemTypeInfo[]>([])
  const [localError, setLocalError] = useState<string | null>(null)
  const [hasLoadedTypes, setHasLoadedTypes] = useState(false)

  // Pending selection state (step 2 of sequential flow)
  const [pendingType, setPendingType] = useState<WorkItemTypeInfo | null>(null)

  // Server actions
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

  const { execute: executeUpdate, status: updateStatus } = useAction(updateWorkItemTypeRulesAction, {
    onSuccess: () => {
      // Reset form after successful add
      setPendingType(null)
      setLocalError(null)
    },
    onError: ({ error }) => {
      setLocalError(error.serverError || 'Failed to update work item types')
    },
  })

  const isSaving = updateStatus === 'executing'
  const error = externalError || localError

  // Fetch available types when ADO is connected and dropdown is opened
  useEffect(() => {
    if (isAdoConnected && isDropdownOpen && !hasLoadedTypes && !isFetching) {
      executeFetchTypes()
    }
  }, [isAdoConnected, isDropdownOpen, hasLoadedTypes, isFetching, executeFetchTypes])

  // Step 1 → Step 2: User selects a type from dropdown
  const handleSelectType = useCallback((typeInfo: WorkItemTypeInfo) => {
    // Check for duplicates immediately
    if (hasTypeInRules(typeInfo.name, workItemTypeRules)) {
      setLocalError('This work item type is already added')
      return
    }
    setPendingType(typeInfo)
    setIsDropdownOpen(false)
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
    executeUpdate({ rules: [...workItemTypeRules, newRule] })
  }, [pendingType, workItemTypeRules, executeUpdate])

  // Remove an existing rule
  const handleRemoveRule = useCallback(
    (ruleId: string) => {
      executeUpdate({ rules: workItemTypeRules.filter((r) => r.id !== ruleId) })
    },
    [workItemTypeRules, executeUpdate]
  )

  const showDropdown = isAdoConnected && !pendingType

  // Filter out already-selected types from dropdown
  const filteredTypes = availableTypes.filter(
    (type) => !hasTypeInRules(type.name, workItemTypeRules)
  )

  return (
    <div className="space-y-4">
      {/* ADO connection required warning */}
      {!isAdoConnected && (
        <InfoBox variant="warning" showIcon>
          Connect to Azure DevOps above to configure work item types.
        </InfoBox>
      )}

      {/* Step 1: Dropdown selector - shown when no pending selection */}
      {showDropdown && (
        <div className="relative max-w-md">
          <Button
            type="button"
            variant="outline"
            className="w-full justify-between"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            disabled={disabled || isSaving}
          >
            <span className="text-muted-foreground">Select work item type...</span>
            {isFetching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>

          {/* Dropdown menu */}
          {isDropdownOpen && (
            <div
              className="absolute top-full left-0 right-0 z-50 mt-1 max-h-64 overflow-auto rounded-md border bg-popover shadow-md"
              onBlur={() => {
                setTimeout(() => setIsDropdownOpen(false), BLUR_DELAY_MS)
              }}
            >
              {isFetching ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  <Text variant="secondary" className="ml-2">Loading types...</Text>
                </div>
              ) : filteredTypes.length === 0 ? (
                <div className="px-3 py-2">
                  <Text variant="secondary">
                    {availableTypes.length === 0
                      ? 'No work item types available'
                      : 'All available types have been added'}
                  </Text>
                </div>
              ) : (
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
                          <FileType2 className="h-4 w-4 shrink-0 text-muted-foreground" />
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
              )}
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
        <FileType2 className="h-4 w-4 shrink-0 text-primary" />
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
        <FileType2 className="h-4 w-4 shrink-0 text-muted-foreground" />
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
