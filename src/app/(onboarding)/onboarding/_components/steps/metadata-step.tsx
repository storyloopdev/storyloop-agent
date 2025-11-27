'use client'

import { useState, useEffect, useRef } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { toast } from 'sonner'
import { Button } from '@/components/button'
import { ToggleTile } from '@/components/toggle-tile'
import { FormSection } from '@/components/form-section'
import { FormError } from '@/components/form-error'
import { updateConnectionOnboarding, getConfiguration } from '@/app/(app)/settings/actions'
import { extractFieldErrors } from '@/lib/errors/extract-zod-errors'
import { DEFAULT_METADATA_FIELDS, METADATA_FIELDS, type MetadataFieldId, isMetadataFieldId } from '@shared/metadata'
import { Loader2, ArrowRight } from 'lucide-react'
import type { SetupStepProps } from '@/lib/onboarding/types'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

export function MetadataStep({ workspaceId, initialConfig, onComplete, onSkip, canSkip }: SetupStepProps) {
  // UX FIX: For onboarding flow, ALWAYS show the form first
  // Only show configured view if user has explicitly saved metadata before
  const initialConfigData = initialConfig as AdoConfiguration | null | undefined

  // Check if metadata was ACTUALLY saved (not just defaults)
  // Be very strict - only show configured view if we're certain metadata was persisted
  const hasExistingMetadata = Boolean(
    initialConfigData?.metadata_fields &&
    Array.isArray(initialConfigData.metadata_fields) &&
    initialConfigData.metadata_fields.length > 0 &&
    // Ensure the fields are valid metadata field IDs
    initialConfigData.metadata_fields.some(field => typeof field === 'string' && field.length > 0)
  )

  const [metadataFields, setMetadataFields] = useState<MetadataFieldId[]>(() => {
    // If metadata exists, use it; otherwise use defaults
    if (hasExistingMetadata && initialConfigData?.metadata_fields) {
      const configured = initialConfigData.metadata_fields.filter(isMetadataFieldId) as MetadataFieldId[]
      return configured.length > 0 ? configured : DEFAULT_METADATA_FIELDS
    }
    return DEFAULT_METADATA_FIELDS
  })

  const [config, setConfig] = useState<AdoConfiguration | null | undefined>(initialConfigData)
  const hasFetchedConfigRef = useRef(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string>('')

  // Fetch config if missing (e.g., after completing ADO step)
  const { execute: fetchConfig, status: fetchStatus } = useAction(getConfiguration, {
    onSuccess: ({ data }) => {
      if (data?.success && data.config) {
        setConfig(data.config)
      }
    },
    onError: () => {
      // Config fetch failed - user will see validation error when they try to save
    },
  })

  // Update config when initialConfig changes
  useEffect(() => {
    if (initialConfig) {
      setConfig(initialConfig as AdoConfiguration)
    }
  }, [initialConfig])

  // Fetch config if missing ADO organization/project (only once)
  useEffect(() => {
    if ((!config?.organization || !config?.project) && !hasFetchedConfigRef.current) {
      hasFetchedConfigRef.current = true
      fetchConfig(undefined)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config?.organization, config?.project]) // Re-check if config changes

  // Update metadataFields from config if it exists
  // This allows users to see their previously saved selections
  useEffect(() => {
    if (config?.metadata_fields && Array.isArray(config.metadata_fields) && config.metadata_fields.length > 0) {
      const configured = config.metadata_fields.filter(isMetadataFieldId) as MetadataFieldId[]
      if (configured.length > 0) {
        // Update the fields from saved config so users see their selections
        setMetadataFields(configured)
      }
    }
  }, [config])

  const { execute, status } = useAction(updateConnectionOnboarding, {
    onSuccess: ({ data }) => {
      if (data?.success) {
        // Clear errors on success
        setFieldErrors({})
        setFormError('')
        // Update config state to reflect saved metadata
        if (config) {
          setConfig({
            ...config,
            metadata_fields: metadataFields,
          })
        }
        toast.success('Metadata configuration saved successfully')
        // Proceed to next step (form is always shown during onboarding)
        onComplete()
      } else {
        setFormError('Failed to save metadata configuration. Please try again.')
      }
    },
    onError: ({ error }) => {
      // Extract and display field-level validation errors
      if (error.validationErrors) {
        const errors = extractFieldErrors(error.validationErrors)
        setFieldErrors(errors)
        setFormError('') // Clear form-level error when showing field errors
      } else if (error.serverError) {
        // Display server errors as form-level errors
        setFormError(error.serverError)
        setFieldErrors({}) // Clear field errors when showing form error
      } else {
        setFormError('Failed to save metadata configuration. Please try again.')
        setFieldErrors({})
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

    // Get existing config to preserve ADO organization and project
    if (!config?.organization || !config?.project) {
      // Config is being fetched or missing - wait or show error
      if (fetchStatus === 'executing') {
        toast.info('Loading Azure DevOps configuration...')
        return
      }
      toast.error('Missing Azure DevOps configuration. Please complete the ADO connection step first.')
      return
    }

    execute({
      organization: config.organization,
      project: config.project,
      metadataFields,
    })
  }

  const isLoading = status === 'executing' || fetchStatus === 'executing'

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      {/* Header section */}
      <div className="border-b border-neutral-200 px-6 py-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-neutral-900">Configure Metadata</h1>
          <p className="text-sm text-neutral-600">
            Choose which metadata fields reviewers will see during reviews. You can change this later in settings.
          </p>
        </div>
      </div>

      {/* Form section */}
      <div className="px-6 py-6">
        <div className="space-y-6">
          {/* UX FIX: Always show the form during onboarding
              The configured view is only useful in settings when users return to edit */}
          <FormSection title="Metadata fields">
            <div className="grid gap-3">
              {METADATA_FIELDS.map((field) => (
                <ToggleTile
                  key={field.id}
                  id={field.id}
                  title={field.label}
                  description={field.description}
                  checked={metadataFields.includes(field.id)}
                  onClick={() => toggleMetadataField(field.id)}
                  disabled={isLoading}
                />
              ))}
            </div>
          </FormSection>

          {/* Form-level error display */}
          {formError && <FormError error={formError} />}

          {/* Continue button */}
          <div className="space-y-3 pt-2">
            <Button
              type="button"
              onClick={handleSave}
              disabled={metadataFields.length === 0 || isLoading}
              className="w-full"
              size="lg"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
            <p className="text-center text-xs text-neutral-500">
              Next: Connect Azure OpenAI (optional)
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

