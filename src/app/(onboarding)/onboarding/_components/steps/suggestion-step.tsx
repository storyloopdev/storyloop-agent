'use client'

import { useState, useEffect } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { toast } from 'sonner'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { RevealableInput } from '@/components/revealable-input'
import { FormSection } from '@/components/form-section'
import { FieldBlock } from '@/components/field-block'
import { FormError } from '@/components/form-error'
import { updateConnectionOnboarding, getConfigurationOnboarding } from '@/app/(app)/settings/actions'
import { extractFieldErrors } from '@/lib/errors/extract-zod-errors'
import { Loader2, ArrowRight, CheckCircle2 } from 'lucide-react'
import type { SetupStepProps } from '@/lib/onboarding/types'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

export function SuggestionStep({ workspaceId, initialConfig, onComplete }: SetupStepProps) {
  const [suggestionEndpoint, setSuggestionEndpoint] = useState('')
  const [suggestionDeployment, setSuggestionDeployment] = useState('')
  const [suggestionApiKey, setSuggestionApiKey] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string>('')
  const [fetchedConfig, setFetchedConfig] = useState<AdoConfiguration | null>(null)
  const [isLoadingConfig, setIsLoadingConfig] = useState(false)

  // Use fetched config if available, otherwise fall back to initialConfig
  const config = (fetchedConfig || initialConfig) as AdoConfiguration | null | undefined
  const isConfigured = Boolean(
    config?.suggestion_endpoint && config?.suggestion_deployment && config?.suggestion_api_key_encrypted
  )

  // Fetch fresh config if initialConfig is missing ADO fields
  // This handles the case where user just completed ADO connection step
  // and initialConfig is stale (from before ADO config was saved)
  useEffect(() => {
    const fetchConfig = async () => {
      // Only fetch if initialConfig is missing org/project
      const typedConfig = initialConfig as AdoConfiguration | null | undefined
      const needsFetch = typedConfig && (!typedConfig.organization || !typedConfig.project)

      if (needsFetch && !fetchedConfig && !isLoadingConfig) {
        console.log('[SuggestionStep] Fetching fresh ADO config (initialConfig is stale)')
        setIsLoadingConfig(true)

        try {
          const result = await getConfigurationOnboarding()
          if (result?.data?.config) {
            console.log('[SuggestionStep] Fetched fresh config:', {
              hasOrg: !!result.data.config.organization,
              hasProject: !!result.data.config.project,
            })
            setFetchedConfig(result.data.config)
          }
        } catch (error) {
          console.error('[SuggestionStep] Failed to fetch config:', error)
        } finally {
          setIsLoadingConfig(false)
        }
      }
    }

    fetchConfig()
  }, [initialConfig, fetchedConfig, isLoadingConfig])

  // Load existing config from props
  useEffect(() => {
    if (config) {
      const hasSuggestion = Boolean(
        config.suggestion_endpoint && config.suggestion_deployment && config.suggestion_api_key_encrypted
      )
      if (hasSuggestion) {
        setSuggestionEndpoint(config.suggestion_endpoint || '')
        setSuggestionDeployment(config.suggestion_deployment || '')
        setIsEditing(false) // Start in view mode
      } else {
        setIsEditing(true) // First time, show form
      }
    } else {
      setIsEditing(true) // No config, show form
    }
  }, [config])

  const { execute, status } = useAction(updateConnectionOnboarding, {
    onSuccess: ({ data }) => {
      if (data?.success) {
        // Clear errors on success
        setFieldErrors({})
        setFormError('')
        toast.success('Configuration saved successfully')
        onComplete()
      } else {
        setFormError('Failed to save configuration. Please try again.')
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
        setFormError('Failed to save configuration. Please try again.')
        setFieldErrors({})
      }
    },
  })

  // Input handlers that clear field errors on change
  const handleEndpointChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFieldErrors(prev => ({ ...prev, suggestionEndpoint: '' }))
    setSuggestionEndpoint(e.target.value)
  }

  const handleDeploymentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFieldErrors(prev => ({ ...prev, suggestionDeployment: '' }))
    setSuggestionDeployment(e.target.value)
  }

  const handleApiKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFieldErrors(prev => ({ ...prev, suggestionApiKey: '' }))
    setSuggestionApiKey(e.target.value)
  }

  const handleSave = () => {
    // If already configured and not editing, just continue
    if (isConfigured && !isEditing) {
      onComplete()
      return
    }

    // Validate required fields
    if (!suggestionEndpoint || !suggestionDeployment || !suggestionApiKey) {
      const missingFields = []
      if (!suggestionEndpoint) missingFields.push('Endpoint')
      if (!suggestionDeployment) missingFields.push('Deployment name')
      if (!suggestionApiKey) missingFields.push('API key')

      toast.error(`Please fill in the following required fields: ${missingFields.join(', ')}`)
      return
    }

    // Get existing config to preserve ADO organization and project
    if (!config?.organization || !config?.project) {
      // Should not happen - ADO step should be completed first
      toast.error('Missing Azure DevOps configuration. Please complete the ADO connection step first.')
      console.error('[SuggestionStep] Missing ADO config:', {
        hasOrg: !!config?.organization,
        hasProject: !!config?.project
      })
      return
    }

    const payload = {
      organization: config.organization,
      project: config.project,
      suggestionEnabled: true,
      suggestionEndpoint,
      suggestionDeployment,
      suggestionApiKey,
    }
    execute(payload)
  }

  const isLoading = status === 'executing'
  const canSave = suggestionEndpoint && suggestionDeployment && suggestionApiKey

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      {/* Header section */}
      <div className="border-b border-neutral-200 px-6 py-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-neutral-900">Connect Azure OpenAI</h1>
          <p className="text-sm text-neutral-600">
            Required to enable AI-powered suggestions.
          </p>
        </div>
      </div>

      {/* Form section */}
      <div className="px-6 py-6">
        <div className="space-y-6">
          {/* Show "already configured" summary if configured and not editing */}
          {isConfigured && !isEditing ? (
            <>
              <div className="rounded-xl border border-green-300/60 bg-green-50/80 p-5">
                <div className="flex items-start gap-3 mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 flex-shrink-0">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-green-800 mb-1">Azure OpenAI Configured</h3>
                    <p className="text-sm text-green-600/90">
                      Connected to {suggestionEndpoint}
                    </p>
                  </div>
                </div>
                <div className="pt-2 border-t border-green-200/60">
                  <Button
                    variant="outline"
                    onClick={() => setIsEditing(true)}
                    size="sm"
                    className="border-green-300/60 text-green-700 hover:bg-green-100/50"
                  >
                    Edit Configuration
                  </Button>
                </div>
              </div>

              {/* Continue button for already configured */}
              <div className="pt-4">
                <Button type="button" onClick={handleSave} className="w-full" size="lg" variant="default">
                  Continue
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
                <p className="mt-3 text-center text-xs text-neutral-500">
                  Click continue to finish setup
                </p>
              </div>
            </>
          ) : (
            <>
              <FormSection title="Azure OpenAI Credentials">
                <div className="space-y-4">
                  <FieldBlock
                    id="suggestion-endpoint"
                    label="Endpoint URL"
                    required
                    error={fieldErrors.suggestionEndpoint}
                    helpText="Your Azure OpenAI resource endpoint (e.g., https://your-resource.openai.azure.com/)"
                  >
                    <Input
                      id="suggestion-endpoint"
                      type="url"
                      value={suggestionEndpoint}
                      onChange={handleEndpointChange}
                      placeholder="https://your-resource.openai.azure.com/"
                      disabled={isLoading}
                    />
                  </FieldBlock>

                  <FieldBlock
                    id="suggestion-deployment"
                    label="Deployment name"
                    required
                    error={fieldErrors.suggestionDeployment}
                    helpText="The name of your deployed model (e.g., gpt-4o-mini)"
                  >
                    <Input
                      id="suggestion-deployment"
                      value={suggestionDeployment}
                      onChange={handleDeploymentChange}
                      placeholder="gpt-4o-mini"
                      disabled={isLoading}
                    />
                  </FieldBlock>

                  <FieldBlock
                    id="suggestion-api-key"
                    label="API key"
                    required
                    error={fieldErrors.suggestionApiKey}
                    helpText="Your Azure OpenAI API key. Stored encrypted at rest."
                  >
                    <RevealableInput
                      id="suggestion-api-key"
                      value={suggestionApiKey}
                      onChange={handleApiKeyChange}
                      placeholder="••••••••••"
                      disabled={isLoading}
                    />
                  </FieldBlock>
                </div>
              </FormSection>

              {/* Form-level error display */}
              {formError && <FormError error={formError} />}

              {/* Continue button */}
              <div className="space-y-3 pt-2">
                <Button type="button" onClick={handleSave} disabled={!canSave || isLoading} className="w-full" size="lg">
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Saving...
                    </>
                  ) : (
                    <>
                      Continue
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </>
                  )}
                </Button>
                <p className="text-center text-xs text-neutral-500">
                  Next: Setup complete
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
