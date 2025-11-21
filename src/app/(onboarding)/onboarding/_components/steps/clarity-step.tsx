'use client'

import { useState, useEffect } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { toast } from 'sonner'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { RevealableInput } from '@/components/shared/revealable-input'
import { Switch } from '@/components/switch'
import { ToggleTile } from '@/components/shared/toggle-tile'
import { FormSection } from '@/components/shared/form-section'
import { updateConnection } from '@/app/(app)/settings/actions'
import { DEFAULT_CLARITY_RULES, type ClarityRuleId } from '@shared/clarity/rules'
import { Loader2, ArrowRight, CheckCircle2 } from 'lucide-react'
import type { SetupStepProps } from '@/lib/onboarding/types'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

export function ClarityStep({ workspaceId, initialConfig, onComplete, onSkip, canSkip }: SetupStepProps) {
  const [clarityEnabled, setClarityEnabled] = useState(false)
  const [clarityEndpoint, setClarityEndpoint] = useState('')
  const [clarityDeployment, setClarityDeployment] = useState('')
  const [clarityApiKey, setClarityApiKey] = useState('')
  const [selectedClarityRules, setSelectedClarityRules] = useState<ClarityRuleId[]>(
    DEFAULT_CLARITY_RULES.filter((rule) => rule.defaultOn !== false).map((rule) => rule.id)
  )
  const [isEditing, setIsEditing] = useState(false)

  // Check if already configured
  const config = initialConfig as AdoConfiguration | null | undefined
  const hasClarity = Boolean(
    config?.clarity_endpoint && config?.clarity_deployment && config?.clarity_api_key_encrypted
  )
  const isConfigured = hasClarity // Clarity is "configured" if settings exist

  // Load existing config from props
  useEffect(() => {
    if (config) {
      const hasClarity = Boolean(
        config.clarity_endpoint && config.clarity_deployment && config.clarity_api_key_encrypted
      )
      setClarityEnabled(hasClarity)
      if (hasClarity) {
        setClarityEndpoint(config.clarity_endpoint || '')
        setClarityDeployment(config.clarity_deployment || '')
        setIsEditing(false) // Start in view mode
      } else {
        setIsEditing(true) // First time, show form
      }
      if (config.clarity_rules && config.clarity_rules.length > 0) {
        setSelectedClarityRules(config.clarity_rules as ClarityRuleId[])
      }
    } else {
      setIsEditing(true) // No config, show form
    }
  }, [initialConfig, config])

  const { execute, status } = useAction(updateConnection, {
    onSuccess: ({ data }) => {
      if (data?.success) {
        onComplete()
      }
    },
  })

  const handleClarityEnabledToggle = (checked: boolean) => {
    setClarityEnabled(checked)
    if (checked && selectedClarityRules.length === 0) {
      setSelectedClarityRules(
        DEFAULT_CLARITY_RULES.filter((rule) => rule.defaultOn !== false).map((rule) => rule.id)
      )
    }
  }

  const handleClarityRuleToggle = (id: ClarityRuleId, checked: boolean) => {
    setSelectedClarityRules((current) => {
      if (checked) {
        return current.includes(id) ? current : [...current, id]
      }
      return current.filter((rule) => rule !== id)
    })
  }

  const handleSave = () => {
    // If already configured and not editing, just continue
    if (isConfigured && !isEditing) {
      onComplete()
      return
    }

    // CRITICAL FIX: If clarity is disabled, just move to next step
    // The button says "Continue without AI scoring" so it should continue, not skip
    if (!clarityEnabled) {
      // User explicitly chose to continue without AI - this is valid completion
      onComplete()
      return
    }

    // CRITICAL FIX: Add explicit validation error messages
    if (!clarityEndpoint || !clarityDeployment || !clarityApiKey) {
      const missingFields = []
      if (!clarityEndpoint) missingFields.push('Endpoint')
      if (!clarityDeployment) missingFields.push('Deployment name')
      if (!clarityApiKey) missingFields.push('API key')

      toast.error(`Please fill in the following required fields: ${missingFields.join(', ')}`)
      return
    }
    if (selectedClarityRules.length === 0) {
      toast.error('Please select at least one scoring rule to continue.')
      return
    }

    // Get existing config to preserve ADO organization and project
    if (!config?.organization || !config?.project) {
      // Should not happen - ADO step should be completed first
      console.error('[ClarityStep] Missing ADO config - cannot save')
      return
    }

    execute({
      organization: config.organization,
      project: config.project,
      clarityEnabled: true,
      clarityEndpoint,
      clarityDeployment,
      clarityApiKey,
      clarityRules: selectedClarityRules,
    })
  }

  const isLoading = status === 'executing'
  const canSave = !clarityEnabled || (clarityEndpoint && clarityDeployment && clarityApiKey && selectedClarityRules.length > 0)

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      {/* Header section */}
      <div className="border-b border-neutral-200 px-6 py-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-neutral-900">AI Clarity Scoring</h1>
          <p className="text-sm text-neutral-600">
            Automatically score work item clarity using Azure OpenAI. You can change this later in settings.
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
                    <h3 className="font-semibold text-green-800 mb-1">Clarity AI Configured</h3>
                    <p className="text-sm text-green-600/90">
                      Connected to Azure OpenAI with {selectedClarityRules.length} active {selectedClarityRules.length === 1 ? 'rule' : 'rules'}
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
                <Button onClick={handleSave} className="w-full" size="lg" variant="default">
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
              <div className="flex items-center justify-between p-4 rounded-lg border border-neutral-200 bg-neutral-50/50">
                <div>
                  <p className="text-sm font-medium text-neutral-900">Enable AI scoring</p>
                  <p className="text-xs text-neutral-500">Requires Azure OpenAI</p>
                </div>
                <Switch checked={clarityEnabled} onCheckedChange={handleClarityEnabledToggle} disabled={isLoading} />
              </div>

              {clarityEnabled && (
                <>
                  <FormSection title="Azure OpenAI Connection">
                    <div className="space-y-4">
                      <div>
                        <label htmlFor="clarity-endpoint" className="text-sm font-medium text-neutral-700 mb-1 block">
                          Endpoint
                        </label>
                        <Input
                          id="clarity-endpoint"
                          value={clarityEndpoint}
                          onChange={(e) => setClarityEndpoint(e.target.value)}
                          placeholder="https://your-resource.openai.azure.com"
                          disabled={isLoading}
                        />
                      </div>

                      <div>
                        <label htmlFor="clarity-deployment" className="text-sm font-medium text-neutral-700 mb-1 block">
                          Deployment name
                        </label>
                        <Input
                          id="clarity-deployment"
                          value={clarityDeployment}
                          onChange={(e) => setClarityDeployment(e.target.value)}
                          placeholder="gpt-4"
                          disabled={isLoading}
                        />
                      </div>

                      <RevealableInput
                        id="clarity-api-key"
                        label="API key"
                        value={clarityApiKey}
                        onChange={(event) => setClarityApiKey(event.target.value)}
                        placeholder="••••••••••"
                        disabled={isLoading}
                        required
                      />
                    </div>
                  </FormSection>

                  <FormSection title="Scoring Rules">
                    <div className="grid gap-3">
                      {DEFAULT_CLARITY_RULES.map((rule) => (
                        <ToggleTile
                          key={rule.id}
                          id={rule.id}
                          title={rule.title}
                          description={rule.description}
                          checked={selectedClarityRules.includes(rule.id)}
                          onClick={() => handleClarityRuleToggle(rule.id, !selectedClarityRules.includes(rule.id))}
                          disabled={isLoading}
                        />
                      ))}
                    </div>
                  </FormSection>
                </>
              )}

              {/* CONSISTENCY FIX: Always use default button style for Continue */}
              <div className="space-y-3 pt-2">
                {clarityEnabled ? (
                  <>
                    <Button onClick={handleSave} disabled={!canSave || isLoading} className="w-full" size="lg">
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
                    {canSkip && onSkip && (
                      <Button variant="ghost" onClick={onSkip} disabled={isLoading} className="w-full">
                        Skip for now
                      </Button>
                    )}
                  </>
                ) : (
                  <Button onClick={handleSave} disabled={isLoading} className="w-full" size="lg" variant="default">
                    Continue
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                )}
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

