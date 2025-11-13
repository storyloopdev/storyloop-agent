'use client'

import { useState, useEffect } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { RevealableInput } from '@/components/shared/revealable-input'
import { Switch } from '@/components/switch'
import { ToggleTile } from '@/components/shared/toggle-tile'
import { FormSection } from '@/components/shared/form-section'
import { updateConnection } from '@/app/(app)/settings/actions'
import { DEFAULT_CLARITY_RULES, type ClarityRuleId } from '@shared/clarity/rules'
import type { SetupStepProps } from '@/lib/onboarding/types'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

export function ClarityStep({ organizationId, initialConfig, onComplete, onSkip, canSkip }: SetupStepProps) {
  const [clarityEnabled, setClarityEnabled] = useState(false)
  const [clarityEndpoint, setClarityEndpoint] = useState('')
  const [clarityDeployment, setClarityDeployment] = useState('')
  const [clarityApiKey, setClarityApiKey] = useState('')
  const [selectedClarityRules, setSelectedClarityRules] = useState<ClarityRuleId[]>(
    DEFAULT_CLARITY_RULES.filter((rule) => rule.defaultOn !== false).map((rule) => rule.id)
  )

  // Load existing config from props
  useEffect(() => {
    const config = initialConfig as AdoConfiguration | null | undefined
    if (config) {
      const hasClarity = Boolean(
        config.clarity_endpoint && config.clarity_deployment && config.clarity_api_key_encrypted
      )
      setClarityEnabled(hasClarity)
      if (hasClarity) {
        setClarityEndpoint(config.clarity_endpoint || '')
        setClarityDeployment(config.clarity_deployment || '')
      }
      if (config.clarity_rules && config.clarity_rules.length > 0) {
        setSelectedClarityRules(config.clarity_rules as ClarityRuleId[])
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
    if (clarityEnabled) {
      if (!clarityEndpoint || !clarityDeployment || !clarityApiKey) {
        return
      }
      if (selectedClarityRules.length === 0) {
        return
      }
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
      clarityEnabled,
      clarityEndpoint: clarityEnabled ? clarityEndpoint : undefined,
      clarityDeployment: clarityEnabled ? clarityDeployment : undefined,
      clarityApiKey: clarityEnabled ? clarityApiKey : undefined,
      clarityRules: clarityEnabled ? selectedClarityRules : [],
    })
  }

  const isLoading = status === 'executing'
  const canSave = !clarityEnabled || (clarityEndpoint && clarityDeployment && clarityApiKey && selectedClarityRules.length > 0)

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
        <p className="text-sm text-neutral-700">
          Configure AI-powered clarity scoring using Azure OpenAI. This is optional and can be set up later.
        </p>
      </div>

      <FormSection title="Enable Clarity AI">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-neutral-900">Enable clarity scoring</p>
            <p className="text-xs text-neutral-500">Use AI to automatically score work item clarity</p>
          </div>
          <Switch checked={clarityEnabled} onCheckedChange={handleClarityEnabledToggle} disabled={isLoading} />
        </div>
      </FormSection>

      {clarityEnabled && (
        <>
          <FormSection title="Azure OpenAI configuration">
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

          <FormSection title="Clarity rules">
            <div className="grid gap-3 sm:grid-cols-2">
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

      <div className="flex items-center gap-3 pt-4">
        {canSkip && onSkip && (
          <Button variant="ghost" onClick={onSkip} disabled={isLoading}>
            Skip for now
          </Button>
        )}
        <Button onClick={handleSave} disabled={!canSave || isLoading}>
          {isLoading ? 'Saving...' : clarityEnabled ? 'Save and continue' : 'Skip Clarity AI'}
        </Button>
      </div>
    </div>
  )
}

