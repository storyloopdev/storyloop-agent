'use client'

import { useCallback } from 'react'
import { useAction } from 'next-safe-action/hooks'

import { FieldsConfig, type FieldsConfigVariant } from '@/components/fields-config'
import {
  MAX_REVIEW_FIELDS,
  MIN_SEARCH_CHARS,
  SEARCH_DEBOUNCE_MS,
  generateFieldId,
  type ReviewFieldConfig,
  type ADOFieldSearchResult,
  type AllowedAdoFieldType,
} from '@shared/review-fields'
import { searchAdoFieldsAction } from '@/app/(app)/settings/actions'

// ============================================================================
// VARIANT CONFIGURATION
// ============================================================================

const REVIEW_FIELDS_VARIANT: FieldsConfigVariant = {
  title: 'Review Fields',
  description: `Choose up to ${MAX_REVIEW_FIELDS} Azure DevOps fields for reviewers to validate. Each selected field creates a separate review item per work item.`,
  maxFields: MAX_REVIEW_FIELDS,
  minSearchChars: MIN_SEARCH_CHARS,
  searchDebounceMs: SEARCH_DEBOUNCE_MS,
  searchPlaceholder: 'Search Azure DevOps fields...',
  emptyMessage: 'No fields selected. Search below to add review fields.',
  adoNotConnectedMessage: 'Connect to Azure DevOps above to configure review fields.',
}

// ============================================================================
// COMPONENT
// ============================================================================

interface ReviewFieldsConfigProps {
  /** Currently selected review fields */
  selectedFields: ReviewFieldConfig[]
  /** Callback when fields change */
  onFieldsChange: (fields: ReviewFieldConfig[]) => void
  /** Whether ADO connection is configured and working */
  isAdoConnected: boolean
  /** Whether the form is currently saving */
  disabled?: boolean
  /** Whether a save is in progress */
  isSaving?: boolean
  /** Error message to display */
  error?: string | null
}

/**
 * ReviewFieldsConfig - Review Field Configuration Component
 *
 * A wrapper around FieldsConfig that provides review-specific configuration.
 * Allows users to search and select Azure DevOps text fields for review rotation.
 */
export function ReviewFieldsConfig({
  selectedFields,
  onFieldsChange,
  isAdoConnected,
  disabled = false,
  isSaving = false,
  error,
}: ReviewFieldsConfigProps) {
  const { executeAsync: searchFields } = useAction(searchAdoFieldsAction)

  const handleSearch = useCallback(
    async (query: string): Promise<ADOFieldSearchResult[]> => {
      const result = await searchFields({ query })
      if (result?.data) {
        return result.data
      }
      return []
    },
    [searchFields]
  )

  const resultToConfig = useCallback(
    (result: ADOFieldSearchResult, existingFields: ReviewFieldConfig[]): ReviewFieldConfig => {
      return {
        id: generateFieldId(result.referenceName),
        adoReferenceName: result.referenceName,
        label: result.name,
        type: result.type.toLowerCase() as AllowedAdoFieldType,
        priority: existingFields.length + 1,
      }
    },
    []
  )

  return (
    <FieldsConfig<ReviewFieldConfig, ADOFieldSearchResult>
      variant={REVIEW_FIELDS_VARIANT}
      selectedFields={selectedFields}
      onFieldsChange={onFieldsChange}
      isAdoConnected={isAdoConnected}
      onSearch={handleSearch}
      resultToConfig={resultToConfig}
      generateFieldId={generateFieldId}
      disabled={disabled}
      isSaving={isSaving}
      error={error}
    />
  )
}
