'use client'

/**
 * OpenAISettings - Client Component
 *
 * Must be client: uses useActionState for form state management (Save)
 * and useAction for imperative test connection (Test button).
 *
 * Uses Next.js recommended hybrid pattern:
 * - useActionState + form action for Save (progressive enhancement)
 * - useAction for Test connection (imperative button click)
 */

import { useActionState, useEffect, useState } from 'react'
import { useAction } from 'next-safe-action/hooks'
import type { AdoConfiguration } from '@/lib/db/types/settings.types'

import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { InfoBox } from '@/components/info-box'
import { RevealableInput } from '@/components/revealable-input'
import { SettingsCard } from '@/app/(app)/settings/_components/settings-card'
import { SettingsRow } from '@/app/(app)/settings/_components/settings-row'
import {
  updateOpenAIConnection,
  testOpenAIConnection,
  type UpdateOpenAIConnectionState,
} from '../../../actions'

const MAX_ENDPOINT_LENGTH = 200
const MAX_DEPLOYMENT_LENGTH = 64

interface OpenAISettingsProps {
  config: AdoConfiguration | null
}

const initialState: UpdateOpenAIConnectionState = {
  success: false,
  message: undefined,
  endpoint: undefined,
  deployment: undefined,
}

export function OpenAISettings({ config }: OpenAISettingsProps) {
  // Track input values for hasChanges calculation and test action
  const [endpoint, setEndpoint] = useState(config?.suggestion_endpoint || '')
  const [deployment, setDeployment] = useState(config?.suggestion_deployment || '')
  const [apiKey, setApiKey] = useState('')
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)

  // useActionState for Save (form submission with progressive enhancement)
  const [state, formAction, isPending] = useActionState(updateOpenAIConnection, initialState)

  // useAction for Test (imperative button click)
  const { execute: executeTest, status: testStatus } = useAction(testOpenAIConnection, {
    onSuccess: ({ data }) => {
      if (data?.success) {
        setTestResult({
          success: true,
          message: data.message || 'Connection successful.',
        })
      }
    },
    onError: ({ error }) => {
      setTestResult({
        success: false,
        message: error.serverError || 'Connection test failed.',
      })
    },
  })

  // Reload page after successful save
  useEffect(() => {
    if (state.success) {
      const timer = setTimeout(() => {
        window.location.reload()
      }, 1500)
      return () => clearTimeout(timer)
    }
  }, [state.success])

  const handleTest = () => {
    setTestResult(null)
    executeTest({
      endpoint,
      deployment,
      ...(apiKey ? { apiKey } : {}),
    })
  }

  const endpointChanged = config ? endpoint !== config.suggestion_endpoint : endpoint.length > 0
  const deploymentChanged = config ? deployment !== config.suggestion_deployment : deployment.length > 0
  const hasChanges = endpointChanged || deploymentChanged || apiKey.length > 0
  const isConfigured = Boolean(config?.suggestion_endpoint && config?.suggestion_deployment)
  const isTesting = testStatus === 'executing'

  return (
    <form action={formAction} noValidate>
      <SettingsCard>
        <SettingsRow
          label="Endpoint URL"
          description="Your Azure OpenAI resource endpoint"
        >
          <Input
            id="openai-endpoint"
            name="endpoint"
            type="url"
            value={endpoint}
            onChange={(e) => {
              setEndpoint(e.target.value)
              setTestResult(null)
            }}
            placeholder="https://your-resource.openai.azure.com/"
            disabled={isPending}
            maxLength={MAX_ENDPOINT_LENGTH}
            autoComplete="off"
          />
        </SettingsRow>

        <SettingsRow
          label="Deployment name"
          description="The name of your deployed model"
        >
          <Input
            id="openai-deployment"
            name="deployment"
            value={deployment}
            onChange={(e) => {
              setDeployment(e.target.value)
              setTestResult(null)
            }}
            placeholder="gpt-4o-mini"
            disabled={isPending}
            maxLength={MAX_DEPLOYMENT_LENGTH}
            autoComplete="off"
          />
        </SettingsRow>

        <SettingsRow
          label="API key"
          description={isConfigured ? 'Leave blank to keep saved key.' : 'Stored encrypted at rest.'}
        >
          <RevealableInput
            id="openai-api-key"
            name="apiKey"
            value={apiKey}
            onChange={(e) => {
              setApiKey(e.target.value)
              setTestResult(null)
            }}
            placeholder="••••••••••"
            disabled={isPending}
            isConfigured={!!config?.suggestion_api_key_encrypted}
          />
        </SettingsRow>

        {(testResult || state.message) && (
          <div className="py-4 border-b border-border/40 last:border-b-0">
            {testResult && (
              <InfoBox variant={testResult.success ? 'success' : 'error'} showIcon>
                {testResult.message}
              </InfoBox>
            )}
            {state.message && !testResult && (
              <InfoBox variant={state.success ? 'success' : 'error'} showIcon>
                {state.message}
              </InfoBox>
            )}
          </div>
        )}

        <SettingsRow label="" fullWidth>
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleTest}
              disabled={isTesting || isPending || !endpoint || !deployment}
            >
              {isTesting ? 'Testing...' : 'Test connection'}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={!hasChanges || isPending}
            >
              {isPending ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </SettingsRow>
      </SettingsCard>
    </form>
  )
}
