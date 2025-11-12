'use client'

import { useState, useEffect } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { RevealableInput } from '@/components/shared/revealable-input'
import { FieldBlock } from '@/components/shared/field-block'
import { FormSection } from '@/components/shared/form-section'
import { Alert, AlertDescription } from '@/components/alert'
import { testConnection, updateConnection } from '@/app/(app)/settings/actions'
import type { SetupStepProps } from '@/lib/onboarding/types'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

export function ADOConnectionStep({ organizationId, initialConfig, onComplete }: SetupStepProps) {
  const [organization, setOrganization] = useState('')
  const [project, setProject] = useState('')
  const [patToken, setPatToken] = useState('')
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)

  // Load existing config from props
  useEffect(() => {
    const config = initialConfig as AdoConfiguration | null | undefined
    if (config) {
      if (config.organization) setOrganization(config.organization)
      if (config.project) setProject(config.project)
    }
  }, [initialConfig])

  const { execute: executeTest, status: testStatus } = useAction(testConnection, {
    onSuccess: ({ data }) => {
      if (data?.success) {
        setTestResult({
          success: true,
          message: data.message || 'Connection successful!',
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

  const { execute: executeSave, status: saveStatus } = useAction(updateConnection, {
    onSuccess: ({ data }) => {
      if (data?.success) {
        // Mark step as complete
        setTimeout(() => {
          onComplete()
        }, 500)
      }
    },
  })

  const handleTest = () => {
    if (!organization || !project || !patToken) {
      setTestResult({
        success: false,
        message: 'Please fill in all fields before testing.',
      })
      return
    }

    setTestResult(null)
    executeTest({
      organization,
      project,
      patToken,
    })
  }

  const handleSave = async () => {
    if (!organization || !project || !patToken) {
      setTestResult({
        success: false,
        message: 'Please fill in all required fields.',
      })
      return
    }

    // Test connection first if not already tested
    if (!testResult?.success) {
      // Test synchronously before saving
      executeTest({
        organization,
        project,
        patToken,
      })
      // Wait a bit for test to complete, then check result
      setTimeout(() => {
        if (testResult?.success) {
          executeSave({
            organization,
            project,
            patToken,
            metadataFields: [], // Will be configured in next step
          })
        }
      }, 500)
      return
    }

    executeSave({
      organization,
      project,
      patToken,
      metadataFields: [], // Will be configured in next step
    })
  }

  const isLoading = saveStatus === 'executing'
  const isTesting = testStatus === 'executing'
  const canSave = organization && project && patToken && testResult?.success

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-blue-100 bg-blue-50 p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-blue-900">
              Connect your Azure DevOps workspace
            </p>
            <p className="text-xs text-blue-700">
              You'll need your organization name, project name, and a Personal Access Token (PAT) with Work Items Read permissions.
            </p>
          </div>
        </div>
      </div>

      <FormSection title="Workspace details">
        <FieldBlock
          id="organization"
          label="Organization"
          required
          helpText={
            <span>
              From https://dev.azure.com/<span className="font-medium">your-organization</span>
            </span>
          }
        >
          <Input
            id="organization"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder="your-organization"
            disabled={isLoading}
          />
        </FieldBlock>

        <FieldBlock id="project" label="Project" required>
          <Input
            id="project"
            value={project}
            onChange={(e) => setProject(e.target.value)}
            placeholder="MyProject"
            disabled={isLoading}
          />
        </FieldBlock>

        <RevealableInput
          id="patToken"
          label="Personal access token"
          value={patToken}
          onChange={(event) => {
            setPatToken(event.target.value)
            setTestResult(null) // Clear test result when token changes
          }}
          placeholder="••••••••••"
          disabled={isLoading || isTesting}
          required
          helpText={
            <span>
              Create a PAT in Azure DevOps with <span className="font-medium">Work Items - Read</span> permissions.
            </span>
          }
        />
      </FormSection>

      {testResult && (
        <Alert variant={testResult.success ? 'default' : 'destructive'}>
          {testResult.success ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          <AlertDescription>{testResult.message}</AlertDescription>
        </Alert>
      )}

      <div className="flex items-center gap-3 pt-4">
        <Button
          onClick={handleTest}
          disabled={!organization || !project || !patToken || isTesting || isLoading}
          variant="outline"
          className="gap-2"
        >
          {isTesting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Testing...
            </>
          ) : (
            'Test connection'
          )}
        </Button>

        <Button
          onClick={handleSave}
          disabled={!canSave || isLoading}
          className="gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            'Save and continue'
          )}
        </Button>
      </div>
    </div>
  )
}

