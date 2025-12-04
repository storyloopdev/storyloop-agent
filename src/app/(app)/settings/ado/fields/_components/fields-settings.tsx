'use client'

import { useState, useCallback } from 'react'
import { useAction } from 'next-safe-action/hooks'
import type { ReviewFieldConfig } from '@shared/review-fields'
import type { MetadataFieldConfig } from '@shared/metadata-fields'

import { MetadataFieldsConfig } from '@/components/metadata-fields-config'
import { ReviewFieldsConfig } from '@/app/(app)/settings/_components/review-fields-config'
import { SavingIndicator } from '@/app/(app)/settings/_components/saving-indicator'
import { SettingsCard } from '@/app/(app)/settings/_components/settings-card'
import { SettingsRow } from '@/app/(app)/settings/_components/settings-row'
import { MAX_REVIEW_FIELDS } from '@shared/review-fields'
import {
  updateReviewFieldsAction,
  updateMetadataFieldsAction,
} from '../../../actions'

interface FieldsSettingsProps {
  isConnected: boolean
  initialReviewFields: ReviewFieldConfig[]
  initialMetadataFields: MetadataFieldConfig[]
}

export function FieldsSettings({
  isConnected,
  initialReviewFields,
  initialMetadataFields,
}: FieldsSettingsProps) {
  // Review fields state
  const [reviewFields, setReviewFields] = useState<ReviewFieldConfig[]>(initialReviewFields)
  const [reviewFieldsError, setReviewFieldsError] = useState<string | null>(null)

  // Metadata state
  const [metadataFields, setMetadataFields] = useState<MetadataFieldConfig[]>(initialMetadataFields)
  const [metadataError, setMetadataError] = useState<string | null>(null)

  // Review fields action
  const { execute: executeUpdateReviewFields, status: reviewFieldsStatus } = useAction(
    updateReviewFieldsAction,
    {
      onSuccess: () => setReviewFieldsError(null),
      onError: ({ error }) => setReviewFieldsError(error.serverError || 'Failed to save review fields.'),
    }
  )

  // Metadata fields action
  const { execute: executeUpdateMetadataFields, status: metadataFieldsStatus } = useAction(
    updateMetadataFieldsAction,
    {
      onSuccess: () => setMetadataError(null),
      onError: ({ error }) => setMetadataError(error.serverError || 'Failed to save metadata fields.'),
    }
  )

  const isReviewFieldsSaving = reviewFieldsStatus === 'executing'
  const isMetadataSaving = metadataFieldsStatus === 'executing'

  const handleReviewFieldsChange = useCallback(
    (fields: ReviewFieldConfig[]) => {
      setReviewFields(fields)
      setReviewFieldsError(null)
      executeUpdateReviewFields({ reviewFields: fields })
    },
    [executeUpdateReviewFields]
  )

  const handleMetadataFieldsChange = useCallback(
    (fields: MetadataFieldConfig[]) => {
      setMetadataFields(fields)
      setMetadataError(null)
      executeUpdateMetadataFields({ metadataFields: fields })
    },
    [executeUpdateMetadataFields]
  )

  return (
    <SettingsCard>
      <div className="relative">
        <SavingIndicator isSaving={isReviewFieldsSaving || isMetadataSaving} position="card" />

        <SettingsRow
          label="Review fields"
          description={`Choose up to ${MAX_REVIEW_FIELDS} fields for reviewers to validate.`}
          fullWidth
        >
          <ReviewFieldsConfig
            selectedFields={reviewFields}
            onFieldsChange={handleReviewFieldsChange}
            isAdoConnected={isConnected}
            isSaving={isReviewFieldsSaving}
            error={reviewFieldsError}
          />
        </SettingsRow>

        <SettingsRow
          label="Metadata fields"
          description="Choose up to 5 Azure DevOps fields to display as context during review."
          fullWidth
        >
          <MetadataFieldsConfig
            selectedFields={metadataFields}
            onFieldsChange={handleMetadataFieldsChange}
            isAdoConnected={isConnected}
            disabled={false}
            isSaving={isMetadataSaving}
            error={metadataError}
          />
        </SettingsRow>
      </div>
    </SettingsCard>
  )
}
