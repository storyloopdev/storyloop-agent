'use client'

import { useState, useEffect } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { Button } from '@/components/button'
import { ToggleTile } from '@/components/shared/toggle-tile'
import { FormSection } from '@/components/shared/form-section'
import { updateConnection } from '@/app/(app)/settings/actions'
import { DEFAULT_METADATA_FIELDS, METADATA_FIELDS, type MetadataFieldId, isMetadataFieldId } from '@shared/metadata'
import type { SetupStepProps } from '@/lib/onboarding/types'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

export function MetadataStep({ organizationId, initialConfig, onComplete, onSkip, canSkip }: SetupStepProps) {
  const [metadataFields, setMetadataFields] = useState<MetadataFieldId[]>(DEFAULT_METADATA_FIELDS)

  // Load existing config from props
  useEffect(() => {
    const config = initialConfig as AdoConfiguration | null | undefined
    if (config?.metadata_fields) {
      const configured = config.metadata_fields.filter(isMetadataFieldId) as MetadataFieldId[]
      if (configured.length > 0) {
        setMetadataFields(configured)
      }
    }
  }, [initialConfig])

  const { execute, status } = useAction(updateConnection, {
    onSuccess: ({ data }) => {
      if (data?.success) {
        onComplete()
      }
    },
  })

  const toggleMetadataField = (id: MetadataFieldId) => {
    setMetadataFields((current) =>
      current.includes(id) ? current.filter((field) => field !== id) : [...current, id]
    )
  }

  const handleSave = () => {
    if (metadataFields.length === 0) {
      return
    }

    // Get existing config to preserve organization and project
    const config = initialConfig as AdoConfiguration | null | undefined
    if (!config?.organization || !config?.project) {
      // Should not happen - ADO step should be completed first
      return
    }

    execute({
      organization: config.organization,
      project: config.project,
      metadataFields,
    })
  }

  const isLoading = status === 'executing'

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
        <p className="text-sm text-neutral-700">
          Choose which metadata fields reviewers will see during clarity checks. You can change this later in settings.
        </p>
      </div>

      <FormSection title="Metadata fields">
        <div className="grid gap-3 sm:grid-cols-2">
          {METADATA_FIELDS.map((field) => (
            <ToggleTile
              key={field.id}
              id={field.id}
              label={field.label}
              description={field.description}
              checked={metadataFields.includes(field.id)}
              onCheckedChange={(checked) => toggleMetadataField(field.id)}
              disabled={isLoading}
            />
          ))}
        </div>
      </FormSection>

      <div className="flex items-center gap-3 pt-4">
        {canSkip && onSkip && (
          <Button variant="ghost" onClick={onSkip} disabled={isLoading}>
            Skip for now
          </Button>
        )}
        <Button onClick={handleSave} disabled={metadataFields.length === 0 || isLoading}>
          {isLoading ? 'Saving...' : 'Save and continue'}
        </Button>
      </div>
    </div>
  )
}

