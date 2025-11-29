'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { X, Search, Loader2 } from 'lucide-react'

import { Button } from '@/components/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/card'
import { Input } from '@/components/input'
import { Stack } from '@/components/layout'
import { InfoBox } from '@/components/info-box'
import { Label } from '@/components/label'
import { Text } from '@/components/typography/text'
import {
  MAX_REVIEW_FIELDS,
  MIN_SEARCH_CHARS,
  SEARCH_DEBOUNCE_MS,
  generateFieldId,
  type ReviewFieldConfig,
  type ADOFieldSearchResult,
} from '@shared/review-fields'
import { searchAdoFieldsAction } from '@/app/(app)/settings/actions'

interface ReviewFieldsConfigProps {
  /** Currently selected review fields */
  selectedFields: ReviewFieldConfig[]
  /** Callback when fields change */
  onFieldsChange: (fields: ReviewFieldConfig[]) => void
  /** Whether ADO connection is configured and working */
  isAdoConnected: boolean
  /** Whether the form is currently saving */
  disabled?: boolean
  /** Error message to display */
  error?: string | null
}

/**
 * ReviewFieldsConfig - Client Component
 *
 * Must be client because:
 * - Uses useState for search query and results
 * - Uses useEffect for debounced search
 * - Uses useAction hook for server action
 * - Handles user interactions (input, click)
 */
export function ReviewFieldsConfig({
  selectedFields,
  onFieldsChange,
  isAdoConnected,
  disabled = false,
  error,
}: ReviewFieldsConfigProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<ADOFieldSearchResult[]>([])
  const [isSearchFocused, setIsSearchFocused] = useState(false)

  const { execute: searchFields, status: searchStatus } = useAction(searchAdoFieldsAction, {
    onSuccess: ({ data }) => {
      if (data) {
        setSearchResults(data)
      }
    },
    onError: () => {
      setSearchResults([])
    },
  })

  const isSearching = searchStatus === 'executing'

  // Debounced search effect
  useEffect(() => {
    if (!isAdoConnected || searchQuery.length < MIN_SEARCH_CHARS) {
      return
    }

    const timer = setTimeout(() => {
      searchFields({ query: searchQuery })
    }, SEARCH_DEBOUNCE_MS)

    return () => clearTimeout(timer)
  }, [searchQuery, isAdoConnected, searchFields])

  // Clear results when query becomes too short (derived from state)
  const effectiveSearchResults = searchQuery.length >= MIN_SEARCH_CHARS ? searchResults : []

  const handleAddField = useCallback(
    (result: ADOFieldSearchResult) => {
      if (selectedFields.length >= MAX_REVIEW_FIELDS) return

      const fieldId = generateFieldId(result.referenceName)
      if (selectedFields.some((f) => f.id === fieldId)) return

      const newField: ReviewFieldConfig = {
        id: fieldId,
        adoReferenceName: result.referenceName,
        label: result.name,
        type: result.type.toLowerCase() as 'string' | 'html' | 'plainText',
        priority: selectedFields.length + 1,
      }

      onFieldsChange([...selectedFields, newField])
      setSearchQuery('')
      setSearchResults([])
    },
    [selectedFields, onFieldsChange]
  )

  const handleRemoveField = useCallback(
    (fieldId: string) => {
      const updated = selectedFields.filter((f) => f.id !== fieldId)
      // Recalculate priorities
      const recalculated = updated.map((field, index) => ({
        ...field,
        priority: index + 1,
      }))
      onFieldsChange(recalculated)
    },
    [selectedFields, onFieldsChange]
  )

  const canAddMore = selectedFields.length < MAX_REVIEW_FIELDS
  const showResults = isSearchFocused && effectiveSearchResults.length > 0

  return (
    <Card>
      <CardHeader>
        <CardTitle>Review Fields</CardTitle>
        <CardDescription>
          Choose up to {MAX_REVIEW_FIELDS} Azure DevOps fields for reviewers to validate. Each selected field creates a
          separate review item per work item.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Stack gap={6}>
          {/* ADO connection required warning */}
          {!isAdoConnected && (
            <InfoBox variant="warning" showIcon>
              Connect to Azure DevOps above to configure review fields.
            </InfoBox>
          )}

          {/* Selected fields list */}
          {selectedFields.length === 0 ? (
              <Text className="text-muted-foreground text-sm">
                No fields selected. Search below to add review fields.
              </Text>
          ) : (
            <div className="space-y-2">
              {selectedFields.map((field) => (
                <SelectedFieldRow
                  key={field.id}
                  field={field}
                  onRemove={() => handleRemoveField(field.id)}
                  disabled={disabled}
                />
              ))}
            </div>
          )}

          {/* Search input */}
          {canAddMore && isAdoConnected && (
            <div className="relative">
              <Stack gap={2}>
                <Label htmlFor="field-search">Add a field</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="field-search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() => setIsSearchFocused(true)}
                    onBlur={() => {
                      // Delay to allow click on results
                      setTimeout(() => setIsSearchFocused(false), 200)
                    }}
                    placeholder="Search Azure DevOps fields..."
                    className="pl-10"
                    disabled={disabled}
                  />
                  {isSearching && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
                  )}
                </div>
                {searchQuery.length > 0 && searchQuery.length < MIN_SEARCH_CHARS && (
                  <Text className="text-xs text-muted-foreground">
                    Type at least {MIN_SEARCH_CHARS} characters to search
                  </Text>
                )}
              </Stack>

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
                            disabled={isSelected || disabled}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-medium">{result.name}</div>
                                <div className="text-xs text-muted-foreground">{result.referenceName}</div>
                              </div>
                              <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                                {result.type}
                              </span>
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

          {/* Error display */}
          {error && (
            <InfoBox variant="error" showIcon>
              {error}
            </InfoBox>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

interface SelectedFieldRowProps {
  field: ReviewFieldConfig
  onRemove: () => void
  disabled?: boolean
}

function SelectedFieldRow({ field, onRemove, disabled }: SelectedFieldRowProps) {
  return (
    <div className="flex items-center justify-between rounded-lg border bg-muted/50 px-3 py-2">
      <div className="flex items-center gap-3 min-w-0">
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-primary/10 text-xs font-medium text-primary">
          {field.priority}
        </span>
        <div className="min-w-0">
          <div className="text-sm font-medium truncate">{field.label}</div>
          <div className="text-xs text-muted-foreground truncate">{field.adoReferenceName}</div>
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
