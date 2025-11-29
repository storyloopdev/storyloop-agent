'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { X, Search, Loader2 } from 'lucide-react'

import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { InfoBox } from '@/components/info-box'
import { Text } from '@/components/typography/text'
import { BLUR_DELAY_MS } from '@shared/utils'

// ============================================================================
// TYPES
// ============================================================================

/**
 * Base interface for field configuration
 * Both ReviewFieldConfig and MetadataFieldConfig extend this shape
 */
export interface BaseFieldConfig {
  id: string
  adoReferenceName: string
  label: string
  type: string
  priority: number
}

/**
 * Base interface for search results
 */
export interface BaseFieldSearchResult {
  referenceName: string
  name: string
  type: string
  description?: string
}

/**
 * Search action signature
 */
export type SearchFieldsAction = (query: string) => Promise<BaseFieldSearchResult[]>

/**
 * Configuration for different field types
 */
export interface FieldsConfigVariant {
  /** Title for the card header */
  title: string
  /** Description for the card header */
  description: string
  /** Maximum number of fields allowed */
  maxFields: number
  /** Minimum characters to trigger search */
  minSearchChars: number
  /** Debounce delay for search (ms) */
  searchDebounceMs: number
  /** Placeholder text for search input */
  searchPlaceholder: string
  /** Message when no fields selected */
  emptyMessage: string
  /** Message when ADO not connected */
  adoNotConnectedMessage: string
}

// ============================================================================
// COMPONENT
// ============================================================================

interface FieldsConfigProps<T extends BaseFieldConfig, R extends BaseFieldSearchResult> {
  /** Configuration variant */
  variant: FieldsConfigVariant
  /** Currently selected fields */
  selectedFields: T[]
  /** Callback when fields change */
  onFieldsChange: (fields: T[]) => void
  /** Whether ADO connection is configured and working */
  isAdoConnected: boolean
  /** Search action to execute */
  onSearch: (query: string) => Promise<R[]>
  /** Convert search result to field config */
  resultToConfig: (result: R, existingFields: T[]) => T
  /** Generate field ID from reference name */
  generateFieldId: (referenceName: string) => string
  /** Whether the form is currently saving */
  disabled?: boolean
  /** Whether a save is in progress (shows loading indicator) */
  isSaving?: boolean
  /** Error message to display */
  error?: string | null
}

/**
 * FieldsConfig - Unified Field Configuration Component
 *
 * A generic component for configuring workspace fields from Azure DevOps.
 * Used as the base for both ReviewFieldsConfig and MetadataFieldsConfig.
 *
 * Must be client because:
 * - Uses useState for search query and results
 * - Uses useEffect for debounced search
 * - Handles user interactions (input, click)
 */
export function FieldsConfig<T extends BaseFieldConfig, R extends BaseFieldSearchResult>({
  variant,
  selectedFields,
  onFieldsChange,
  isAdoConnected,
  onSearch,
  resultToConfig,
  generateFieldId,
  disabled = false,
  isSaving = false,
  error,
}: FieldsConfigProps<T, R>) {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<R[]>([])
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [isSearching, setIsSearching] = useState(false)

  // Track debounce timer
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Handle search query change with debouncing
  const handleSearchQueryChange = useCallback(
    (newQuery: string) => {
      setSearchQuery(newQuery)

      // Clear any existing timer
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
        debounceTimerRef.current = null
      }

      // Only search if ADO connected and query long enough
      if (isAdoConnected && newQuery.length >= variant.minSearchChars) {
        setIsSearching(true)
        debounceTimerRef.current = setTimeout(async () => {
          try {
            const results = await onSearch(newQuery)
            setSearchResults(results)
          } catch {
            setSearchResults([])
          } finally {
            setIsSearching(false)
          }
        }, variant.searchDebounceMs)
      }
    },
    [isAdoConnected, onSearch, variant.minSearchChars, variant.searchDebounceMs]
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
    isAdoConnected && searchQuery.length >= variant.minSearchChars ? searchResults : []

  const handleAddField = useCallback(
    (result: R) => {
      if (selectedFields.length >= variant.maxFields) return

      const fieldId = generateFieldId(result.referenceName)
      if (selectedFields.some((f) => f.id === fieldId)) return

      const newField = resultToConfig(result, selectedFields)

      onFieldsChange([...selectedFields, newField])
      setSearchQuery('')
      setSearchResults([])
    },
    [selectedFields, onFieldsChange, generateFieldId, resultToConfig, variant.maxFields]
  )

  const handleRemoveField = useCallback(
    (fieldId: string) => {
      const updated = selectedFields.filter((f) => f.id !== fieldId)
      // Recalculate priorities
      const recalculated = updated.map((field, index) => ({
        ...field,
        priority: index + 1,
      })) as T[]
      onFieldsChange(recalculated)
    },
    [selectedFields, onFieldsChange]
  )

  const canAddMore = selectedFields.length < variant.maxFields
  const showResults = isSearchFocused && effectiveSearchResults.length > 0

  return (
    <div className="space-y-4">
      {/* ADO connection required warning */}
      {!isAdoConnected && (
        <InfoBox variant="warning" showIcon>
          {variant.adoNotConnectedMessage}
        </InfoBox>
      )}

      {/* Search input - shown first when ADO is connected */}
      {canAddMore && isAdoConnected && (
        <div className="relative max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="field-search"
              value={searchQuery}
              onChange={(e) => handleSearchQueryChange(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => {
                // Delay to allow click on results
                setTimeout(() => setIsSearchFocused(false), BLUR_DELAY_MS)
              }}
              placeholder={variant.searchPlaceholder}
              className="pl-10"
              disabled={disabled || isSaving}
              autoComplete="off"
            />
            {isSearching && (
              <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
            )}
          </div>
          {searchQuery.length > 0 && searchQuery.length < variant.minSearchChars && (
            <Text variant="help" className="mt-1">
              Type at least {variant.minSearchChars} characters to search
            </Text>
          )}

          {/* Search results dropdown */}
          {showResults && (
            <div className="absolute top-full left-0 right-0 z-50 mt-1 max-h-64 overflow-auto rounded-md border bg-popover shadow-md">
              <ul className="py-1" role="listbox">
                {effectiveSearchResults.map((result) => {
                  const isSelected = selectedFields.some(
                    (f) => f.id === generateFieldId(result.referenceName)
                  )

                  return (
                    <li key={result.referenceName}>
                      <button
                        type="button"
                        className={`w-full px-3 py-2 text-left text-sm hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed ${
                          isSelected ? 'opacity-50' : ''
                        }`}
                        onClick={() => !isSelected && handleAddField(result)}
                        disabled={isSelected || disabled || isSaving}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <Text variant="strong" as="div">{result.name}</Text>
                            <Text variant="help" as="div" className="truncate">
                              {result.referenceName}
                            </Text>
                            {result.description && (
                              <Text variant="help" as="div" className="mt-1 line-clamp-2">
                                {result.description}
                              </Text>
                            )}
                          </div>
                          <Text variant="help" as="span" className="bg-muted px-1.5 py-0.5 rounded shrink-0">
                            {result.type}
                          </Text>
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Selected fields list - shown below search */}
      {selectedFields.length > 0 && (
        <div className="space-y-2">
          {selectedFields.map((field) => (
            <SelectedFieldRow
              key={field.id}
              field={field}
              onRemove={() => handleRemoveField(field.id)}
              disabled={disabled || isSaving}
            />
          ))}
        </div>
      )}

      {/* Max fields reached message */}
      {!canAddMore && isAdoConnected && (
        <Text variant="help">
          Maximum of {variant.maxFields} fields reached
        </Text>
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

interface SelectedFieldRowProps {
  field: BaseFieldConfig
  onRemove: () => void
  disabled?: boolean
}

function SelectedFieldRow({ field, onRemove, disabled }: SelectedFieldRowProps) {
  return (
    <div className="flex items-center justify-between rounded-lg border bg-muted/50 px-3 py-2 max-w-md">
      <div className="flex items-center gap-3 min-w-0">
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-primary/10 text-xs font-medium text-primary">
          {field.priority}
        </span>
        <div className="min-w-0">
          <Text variant="strong" as="div" className="truncate">{field.label}</Text>
          <Text variant="help" as="div" className="truncate">{field.adoReferenceName}</Text>
        </div>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remove ${field.label}`}
        className="shrink-0 ml-2"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  )
}
