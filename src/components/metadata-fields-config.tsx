'use client'

import { useCallback } from 'react'
import { useAction } from 'next-safe-action/hooks'

import { FieldsConfig, type FieldsConfigVariant } from '@/app/(app)/settings/_components/fields-config'
import {
  MAX_METADATA_FIELDS,
  MIN_SEARCH_CHARS,
  SEARCH_DEBOUNCE_MS,
  generateFieldId,
  type MetadataFieldConfig,
  type MetadataFieldSearchResult,
  type AllowedMetadataFieldType,
} from '@shared/metadata-fields'
import { searchAdoMetadataFieldsAction } from '@/app/(app)/settings/actions'

// ============================================================================
// VARIANT CONFIGURATION
// ============================================================================

const METADATA_FIELDS_VARIANT: FieldsConfigVariant = {
  title: 'Metadata Fields',
  description: `Choose up to ${MAX_METADATA_FIELDS} Azure DevOps fields to display as context during review. These fields help reviewers understand the work item being reviewed.`,
  maxFields: MAX_METADATA_FIELDS,
  minSearchChars: MIN_SEARCH_CHARS,
  searchDebounceMs: SEARCH_DEBOUNCE_MS,
  searchPlaceholder: 'Search Azure DevOps fields...',
  emptyMessage: 'No fields selected. Search below to add metadata fields.',
  adoNotConnectedMessage: 'Connect to Azure DevOps above to configure metadata fields.',
}

// ============================================================================
// COMPONENT
// ============================================================================

interface MetadataFieldsConfigProps {
  /** Currently selected metadata fields */
  selectedFields: MetadataFieldConfig[]
  /** Callback when fields change */
  onFieldsChange: (fields: MetadataFieldConfig[]) => void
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
 * MetadataFieldsConfig - Metadata Field Configuration Component
 *
 * A wrapper around FieldsConfig that provides metadata-specific configuration.
 * Allows users to search and select Azure DevOps fields to display as context
 * during the review process.
 */
export function MetadataFieldsConfig({
  selectedFields,
  onFieldsChange,
  isAdoConnected,
  disabled = false,
  isSaving = false,
  error,
}: MetadataFieldsConfigProps) {
  const { executeAsync: searchFields } = useAction(searchAdoMetadataFieldsAction)

  const handleSearch = useCallback(
    async (query: string): Promise<MetadataFieldSearchResult[]> => {
      const result = await searchFields({ query })
      if (result?.data) {
        return result.data
      }
      return []
    },
    [searchFields]
  )

  const resultToConfig = useCallback(
    (result: MetadataFieldSearchResult, existingFields: MetadataFieldConfig[]): MetadataFieldConfig => {
      return {
        id: generateFieldId(result.referenceName),
        adoReferenceName: result.referenceName,
        label: result.name,
        type: result.type.toLowerCase() as AllowedMetadataFieldType,
        priority: existingFields.length + 1,
      }
    },
    []
  )

  return (
    <FieldsConfig<MetadataFieldConfig, MetadataFieldSearchResult>
      variant={METADATA_FIELDS_VARIANT}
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
