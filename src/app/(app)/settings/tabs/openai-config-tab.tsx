'use client'

import { useState } from 'react'
import { useAction } from 'next-safe-action/hooks'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

import { FormSection } from '@/components/form-section'
import { FieldBlock } from '@/components/field-block'
import { RevealableInput } from '@/components/revealable-input'
import { Button } from '@/components/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/card'
import { Input } from '@/components/input'

import { updateOpenAIConnection, testOpenAIConnection } from '../actions'

interface OpenAIConfigTabProps {
  config: AdoConfiguration | null
}

export default function OpenAIConfigTab({ config }: OpenAIConfigTabProps) {
  const [endpoint, setEndpoint] = useState(config?.suggestion_endpoint || '')
  const [deployment, setDeployment] = useState(config?.suggestion_deployment || '')
  const [apiKey, setApiKey] = useState('')
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)

  const endpointChanged = config ? endpoint !== config.suggestion_endpoint : endpoint.length > 0
  const deploymentChanged = config ? deployment !== config.suggestion_deployment : deployment.length > 0

  const { execute, status, result } = useAction(updateOpenAIConnection, {
    onSuccess: ({ data }) => {
      if (data?.success) {
        setTimeout(() => {
          window.location.reload()
        }, 1500)
      }
    },
  })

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

  const handleTest = () => {
    setTestResult(null)
    executeTest({
      endpoint,
      deployment,
      ...(apiKey ? { apiKey } : {}),
    })
  }

  const handleSave = () => {
    execute({
      endpoint,
      deployment,
      ...(apiKey ? { apiKey } : {}),
    })
  }

  const hasChanges = endpointChanged || deploymentChanged || apiKey.length > 0
  const isConfigured = Boolean(config?.suggestion_endpoint && config?.suggestion_deployment)
  const isLoading = status === 'executing'
  const isTesting = testStatus === 'executing'

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Azure OpenAI Configuration</CardTitle>
          <CardDescription>
            Configure your Azure OpenAI resource to enable AI-powered suggestions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FormSection title="Credentials">
            <div className="space-y-4">
              <FieldBlock
                id="openai-endpoint"
                label="Endpoint URL"
                required
                helpText="Your Azure OpenAI resource endpoint (e.g., https://your-resource.openai.azure.com/)"
              >
                <Input
                  id="openai-endpoint"
                  type="url"
                  value={endpoint}
                  onChange={(e) => setEndpoint(e.target.value)}
                  placeholder="https://your-resource.openai.azure.com/"
                  disabled={isLoading}
                />
              </FieldBlock>

              <FieldBlock
                id="openai-deployment"
                label="Deployment name"
                required
                helpText="The name of your deployed model (e.g., gpt-4o-mini)"
              >
                <Input
                  id="openai-deployment"
                  value={deployment}
                  onChange={(e) => setDeployment(e.target.value)}
                  placeholder="gpt-4o-mini"
                  disabled={isLoading}
                />
              </FieldBlock>

              <RevealableInput
                id="openai-api-key"
                label="API key"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                placeholder={isConfigured ? '••••••••••' : 'Enter your API key'}
                helpText="Your Azure OpenAI API key. Stored encrypted at rest."
                disabled={isLoading}
                required={!isConfigured}
              />

              {testResult && (
                <div
                  className={`rounded-lg border p-3 ${
                    testResult.success
                      ? 'border-green-200 bg-green-50 text-green-900'
                      : 'border-red-200 bg-red-50 text-red-900'
                  }`}
                >
                  <p className="text-sm">{testResult.message}</p>
                </div>
              )}
            </div>
          </FormSection>
        </CardContent>
        <CardFooter className="flex justify-between border-t px-6 py-4">
          <Button variant="outline" onClick={handleTest} disabled={isTesting || isLoading}>
            {isTesting ? 'Testing...' : 'Test Connection'}
          </Button>
          <Button onClick={handleSave} disabled={!hasChanges || isLoading}>
            {isLoading ? 'Saving...' : 'Save Changes'}
          </Button>
        </CardFooter>
      </Card>

      {result?.serverError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          {result.serverError}
        </div>
      )}

      {result?.data?.success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-900">
          Configuration saved successfully.
        </div>
      )}
    </div>
  )
}
