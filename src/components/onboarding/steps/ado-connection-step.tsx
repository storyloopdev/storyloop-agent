'use client'

import { useState, useEffect } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { AlertCircle, CheckCircle2, Loader2, ArrowRight } from 'lucide-react'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { RevealableInput } from '@/components/shared/revealable-input'
import { FieldBlock } from '@/components/shared/field-block'
import { FormSection } from '@/components/shared/form-section'
import { Alert, AlertDescription } from '@/components/alert'
import { testConnection, updateConnection } from '@/app/(app)/settings/actions'
import type { SetupStepProps } from '@/lib/onboarding/types'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

export function ADOConnectionStep({ workspaceId, initialConfig, onComplete }: SetupStepProps) {
  const [organization, setOrganization] = useState('')
  const [project, setProject] = useState('')
  const [patToken, setPatToken] = useState('')
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [isSaved, setIsSaved] = useState(false)
  const [isEditing, setIsEditing] = useState(false)

  // Check if already configured
  const config = initialConfig as AdoConfiguration | null | undefined
  const isConfigured = Boolean(config?.organization && config?.project && config?.pat_token_encrypted)

  console.log('[ADOConnectionStep] Render state:', {
    isConfigured,
    isEditing,
    hasOrg: !!config?.organization,
    hasProject: !!config?.project,
    hasPAT: !!config?.pat_token_encrypted,
  })

  // Load existing config from props
  useEffect(() => {
    if (config) {
      if (config.organization) setOrganization(config.organization)
      if (config.project) setProject(config.project)

      // If already configured, start in "view" mode (not editing)
      if (isConfigured) {
        setIsSaved(true)
        setIsEditing(false)
      } else {
        // First time setup - show form immediately
        setIsEditing(true)
      }
    } else {
      // No config - show form
      setIsEditing(true)
    }
  }, [initialConfig, config, isConfigured])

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
        setIsSaved(true)
        // Mark step as complete
        setTimeout(() => {
          onComplete()
        }, 500)
      }
    },
    onError: ({ error }) => {
      let errorMessage = 'Failed to save configuration.'

      if (error.serverError) {
        errorMessage = String(error.serverError)
      } else if (error.validationErrors) {
        const firstError = error.validationErrors?._errors?.[0]
        if (firstError) {
          errorMessage = firstError
        }
      }

      setTestResult({
        success: false,
        message: errorMessage,
      })
    },
  })

  const handleTest = () => {
    console.log('[ADOConnectionStep] handleTest called:', {
      hasOrganization: !!organization,
      hasProject: !!project,
      hasPatToken: !!patToken,
    })

    if (!organization || !project || !patToken) {
      console.log('[ADOConnectionStep] Missing required fields for test')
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
    console.log('[ADOConnectionStep] handleSave called:', {
      isConfigured,
      isEditing,
      hasOrganization: !!organization,
      hasProject: !!project,
      hasPatToken: !!patToken,
    })

    // If already configured and not editing, save to mark as complete
    if (isConfigured && !isEditing) {
      console.log('[ADOConnectionStep] Already configured - saving to mark complete')
      // Save with existing Azure DevOps org/project (no PAT = keep existing encrypted value)
      executeSave({
        organization,
        project,
        patToken: undefined, // Keep existing encrypted PAT
        metadataFields: (config?.metadata_fields || []) as any, // Preserve existing metadata
      })
      return
    }

    // Validate required fields
    if (!organization || !project) {
      setTestResult({
        success: false,
        message: 'Please fill in organization and project.',
      })
      return
    }

    // If editing and PAT is empty, keep existing (optional update)
    const isUpdatingPat = Boolean(patToken)

    // If entering new PAT, must test first
    if (isUpdatingPat && !testResult?.success) {
      setTestResult({
        success: false,
        message: 'Please test the connection first.',
      })
      return
    }

    // If first time setup, PAT is required and must be tested
    if (!isConfigured && !patToken) {
      setTestResult({
        success: false,
        message: 'Please enter a PAT token.',
      })
      return
    }

    if (!isConfigured && !testResult?.success) {
      setTestResult({
        success: false,
        message: 'Please test the connection first.',
      })
      return
    }

    console.log('[ADOConnectionStep] Saving configuration:', {
      organization,
      project,
      updatingPAT: isUpdatingPat,
    })

    executeSave({
      organization,
      project,
      patToken: isUpdatingPat ? patToken : undefined, // Only send if user entered new one
      metadataFields: (config?.metadata_fields || []) as any, // Preserve existing metadata
    })
  }

  const isLoading = saveStatus === 'executing'
  const isTesting = testStatus === 'executing'

  // Allow proceed if: already configured OR (has values and tested successfully)
  const canProceed =
    (isConfigured && !isEditing) || // Already configured, not editing
    isSaved || // Just saved successfully
    (organization && project && patToken && testResult?.success && !isLoading) // Tested successfully

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      {/* Header section */}
      <div className="border-b border-neutral-200 px-6 py-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-neutral-900">Connect Azure DevOps</h1>
          <p className="text-sm text-neutral-600">
            Connect your Azure DevOps workspace to start reviewing work items.
          </p>
        </div>
      </div>

      {/* Form section */}
      <div className="px-6 py-6">
        <div className="space-y-6">
          {/* Show "already configured" summary if configured and not editing */}
          {isConfigured && !isEditing ? (
            <>
              <div className="rounded-xl border border-neutral-200 bg-neutral-50/50 p-5">
                <div className="flex items-start gap-3 mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 flex-shrink-0">
                    <CheckCircle2 className="h-5 w-5 text-green-600/70" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-neutral-900 mb-1">Azure DevOps Connected</h3>
                    <p className="text-sm text-neutral-600">
                      Connected to <span className="font-medium text-neutral-900">{organization}</span>/{project}
                    </p>
                  </div>
                </div>
                <div className="pt-2 border-t border-neutral-200">
                  <Button 
                    variant="outline" 
                    onClick={() => setIsEditing(true)} 
                    size="sm"
                    className="border-neutral-300 text-neutral-700 hover:bg-neutral-100"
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
                  Next: Configure metadata (optional)
                </p>
              </div>
            </>
          ) : (
            <>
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

                {/* PAT token - show when editing (optional to update) */}
                {isEditing && (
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
                    required={!isConfigured} // Only required on first setup
                    helpText={
                      isConfigured
                        ? "Leave blank to keep existing token. Enter new token to update."
                        : "Create a PAT in Azure DevOps with Work Items - Read permissions."
                    }
                  />
                )}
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

              {/* Only show test button if entering new PAT */}
              {isEditing && patToken && (
                <div className="flex items-center gap-3">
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
                </div>
              )}

              {/* Continue button */}
              <div className="pt-2">
                <Button
                  onClick={handleSave}
                  className="w-full"
                  disabled={!canProceed || isLoading}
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
                <p className="mt-3 text-center text-xs text-neutral-500">
                  Next: Configure metadata (optional)
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

