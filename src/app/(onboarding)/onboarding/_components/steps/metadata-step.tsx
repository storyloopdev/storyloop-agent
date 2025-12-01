'use client'

import { useState, useEffect, useRef } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { toast } from 'sonner'
import { Button } from '@/components/button'
import { MetadataFieldsConfig } from '@/components/metadata-fields-config'
import { FormError } from '@/components/form-error'
import { updateMetadataFieldsAction, getConfiguration } from '@/app/(app)/settings/actions'
import { extractFieldErrors } from '@/lib/errors/extract-zod-errors'
import { Loader2, ArrowRight } from 'lucide-react'
import type { SetupStepProps } from '@/lib/onboarding/types'
import type { AdoConfiguration } from '@/lib/db/queries/settings'
import type { MetadataFieldConfig } from '@shared/metadata-fields'

export function MetadataStep({ workspaceId: _workspaceId, initialConfig, onComplete, onSkip: _onSkip, canSkip }: SetupStepProps) {
  const initialConfigData = initialConfig as AdoConfiguration | null | undefined

  const [metadataFields, setMetadataFields] = useState<MetadataFieldConfig[]>([])
  const [config, setConfig] = useState<AdoConfiguration | null | undefined>(initialConfigData)
  const hasFetchedConfigRef = useRef(false)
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
  }, [config?.organization, config?.project])

  // Save action
  const { execute, status } = useAction(updateMetadataFieldsAction, {
    onSuccess: ({ data }) => {
      if (data?.success) {
        setFormError('')
        toast.success('Metadata configuration saved successfully')
        onComplete()
      } else {
        setFormError('Failed to save metadata configuration. Please try again.')
      }
    },
    onError: ({ error }) => {
      if (error.validationErrors) {
        const errors = extractFieldErrors(error.validationErrors)
        setFormError(Object.values(errors).join(', ') || 'Validation error')
      } else if (error.serverError) {
        setFormError(error.serverError)
      } else {
        setFormError('Failed to save metadata configuration. Please try again.')
      }
    },
  })

  const handleSave = () => {
    // Metadata fields are optional during onboarding - can be empty
    execute({ metadataFields })
  }

  const handleSkip = () => {
    // Skip saves empty metadata fields
    execute({ metadataFields: [] })
  }

  const isLoading = status === 'executing' || fetchStatus === 'executing'
  const isAdoConnected = Boolean(config?.organization && config?.project)

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      {/* Header section */}
      <div className="border-b border-neutral-200 px-6 py-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-neutral-900">Configure Metadata</h1>
          <p className="text-sm text-neutral-600">
            Choose which Azure DevOps fields to display as context during reviews. You can change this later in settings.
          </p>
        </div>
      </div>

      {/* Form section */}
      <div className="px-6 py-6">
        <div className="space-y-6">
          <MetadataFieldsConfig
            selectedFields={metadataFields}
            onFieldsChange={setMetadataFields}
            isAdoConnected={isAdoConnected}
            disabled={isLoading}
            isSaving={status === 'executing'}
            error={null}
          />

          {/* Form-level error display */}
          {formError && <FormError error={formError} />}

          {/* Continue button */}
          <div className="space-y-3 pt-2">
            <Button
              type="button"
              onClick={handleSave}
              disabled={isLoading}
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
                  {metadataFields.length > 0 ? 'Continue' : 'Continue without metadata'}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
            {canSkip && (
              <Button
                type="button"
                variant="ghost"
                onClick={handleSkip}
                disabled={isLoading}
                className="w-full"
              >
                Skip for now
              </Button>
            )}
            <p className="text-center text-xs text-neutral-500">
              Next: Connect Azure OpenAI (optional)
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
