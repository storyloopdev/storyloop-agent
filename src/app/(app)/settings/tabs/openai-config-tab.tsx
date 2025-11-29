'use client'

import { useState } from 'react'
import { useAction } from 'next-safe-action/hooks'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

import { InfoBox } from '@/components/info-box'
import { RevealableInput } from '@/components/revealable-input'
import { Button } from '@/components/button'
import { Card, CardContent, CardFooter, CardTitle, CardDescription } from '@/components/card'
import { Input } from '@/components/input'
import { Label } from '@/components/label'
import { Text } from '@/components/typography/text'

import { updateOpenAIConnection, testOpenAIConnection } from '../actions'

// Azure OpenAI field limits
const MAX_ENDPOINT_LENGTH = 200
const MAX_DEPLOYMENT_LENGTH = 64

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
    <Card>
      <CardContent className="pt-6 space-y-4">
        <div className="space-y-1.5">
          <CardTitle>Azure OpenAI connection</CardTitle>
          <CardDescription>Connection details and credentials for AI-powered features.</CardDescription>
        </div>

        {/* Endpoint URL */}
        <div className="space-y-2">
          <Label htmlFor="openai-endpoint">
            Endpoint URL <span className="text-red-500">*</span>
          </Label>
          <Input
            id="openai-endpoint"
            type="url"
            value={endpoint}
            onChange={(e) => {
              setEndpoint(e.target.value)
              setTestResult(null)
            }}
            placeholder="https://your-resource.openai.azure.com/"
            disabled={isLoading}
            maxLength={MAX_ENDPOINT_LENGTH}
            autoComplete="off"
            className="max-w-md"
          />
          <Text variant="help">
            Your Azure OpenAI resource endpoint
          </Text>
        </div>

        {/* Deployment name */}
        <div className="space-y-2">
          <Label htmlFor="openai-deployment">
            Deployment name <span className="text-red-500">*</span>
          </Label>
          <Input
            id="openai-deployment"
            value={deployment}
            onChange={(e) => {
              setDeployment(e.target.value)
              setTestResult(null)
            }}
            placeholder="gpt-4o-mini"
            disabled={isLoading}
            maxLength={MAX_DEPLOYMENT_LENGTH}
            autoComplete="off"
            className="max-w-xs"
          />
          <Text variant="help">
            The name of your deployed model
          </Text>
        </div>

        {/* API Key */}
        <div className="max-w-sm">
          <RevealableInput
            id="openai-api-key"
            label="API key"
            value={apiKey}
            onChange={(event) => {
              setApiKey(event.target.value)
              setTestResult(null)
            }}
            placeholder={isConfigured ? '••••••••••' : 'Enter your API key'}
            helpText={isConfigured ? 'Leave blank to keep saved key.' : 'Your Azure OpenAI API key. Stored encrypted at rest.'}
            disabled={isLoading}
            required
            isConfigured={!!config?.suggestion_api_key_encrypted}
          />
        </div>

        {testResult && (
          <InfoBox variant={testResult.success ? 'success' : 'error'} showIcon className="max-w-sm">
            {testResult.message}
          </InfoBox>
        )}

        {result?.serverError && (
          <InfoBox variant="error" showIcon className="max-w-sm">
            {result.serverError}
          </InfoBox>
        )}

        {result?.data?.success && (
          <InfoBox variant="success" showIcon className="max-w-sm">
            Configuration saved successfully.
          </InfoBox>
        )}
      </CardContent>
      <CardFooter>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleTest}
          disabled={isTesting || isLoading || !endpoint || !deployment}
        >
          {isTesting ? 'Testing…' : 'Test connection'}
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={handleSave}
          disabled={!hasChanges || isLoading}
        >
          {isLoading ? 'Saving…' : 'Save'}
        </Button>
      </CardFooter>
    </Card>
  )
}
