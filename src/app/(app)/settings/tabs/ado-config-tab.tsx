'use client'

import { useMemo, useState } from 'react'
import { useAction } from 'next-safe-action/hooks'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

import { FormSection } from '@/components/shared/form-section'
import { FieldBlock } from '@/components/shared/field-block'
import { RevealableInput } from '@/components/shared/revealable-input'
import { ToggleTile } from '@/components/shared/toggle-tile'
import { Button } from '@/components/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/card'
import { Input } from '@/components/input'
import { Switch } from '@/components/switch'
import {
  DEFAULT_METADATA_FIELDS,
  METADATA_FIELDS,
  type MetadataFieldId,
  isMetadataFieldId,
} from '@shared/metadata'
import type { ClarityRule, ClarityRuleId } from '@shared/clarity/rules'

import { updateConnection, testConnection } from '../actions'

interface ADOConfigTabProps {
  config: AdoConfiguration | null
  clarityRules: ClarityRule[]
}

function arraysEqual(a: MetadataFieldId[], b: MetadataFieldId[]): boolean {
  if (a.length !== b.length) return false
  const aSorted = [...a].sort()
  const bSorted = [...b].sort()
  return aSorted.every((value, index) => value === bSorted[index])
}

function stringArraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false
  const aSorted = [...a].sort()
  const bSorted = [...b].sort()
  return aSorted.every((value, index) => value === bSorted[index])
}

export default function ADOConfigTab({ config, clarityRules }: ADOConfigTabProps) {
  const initialMetadata = useMemo<MetadataFieldId[]>(() => {
    const configured = config?.metadata_fields?.filter(isMetadataFieldId)
    if (configured && configured.length > 0) {
      return configured as MetadataFieldId[]
    }
    return DEFAULT_METADATA_FIELDS
  }, [config?.metadata_fields])

  const initialClaritySelection = useMemo<ClarityRuleId[]>(() => {
    const validIds = new Set<ClarityRuleId>(clarityRules.map((rule) => rule.id))
    const configured = config?.clarity_rules?.filter((rule): rule is ClarityRuleId =>
      validIds.has(rule as ClarityRuleId),
    )
    if (configured && configured.length > 0) {
      return configured
    }
    return clarityRules.filter((rule) => rule.defaultOn !== false).map((rule) => rule.id)
  }, [clarityRules, config?.clarity_rules])

  const initialClarityEnabled = Boolean(
    config?.clarity_endpoint && config?.clarity_deployment && config?.clarity_api_key_encrypted,
  )

  const [organization, setOrganization] = useState(config?.organization || '')
  const [project, setProject] = useState(config?.project || '')
  const [patToken, setPatToken] = useState('')
  const [metadataFields, setMetadataFields] = useState<MetadataFieldId[]>(initialMetadata)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [metadataError, setMetadataError] = useState<string | null>(null)
  const [clarityEnabled, setClarityEnabled] = useState(initialClarityEnabled)
  const [clarityEndpoint, setClarityEndpoint] = useState(config?.clarity_endpoint ?? '')
  const [clarityDeployment, setClarityDeployment] = useState(config?.clarity_deployment ?? '')
  const [clarityApiKey, setClarityApiKey] = useState('')
  const [selectedClarityRules, setSelectedClarityRules] = useState<ClarityRuleId[]>(initialClaritySelection)
  const [clarityError, setClarityError] = useState<string | null>(null)

  const organizationChanged = config ? organization !== config.organization : organization.length > 0
  const projectChanged = config ? project !== config.project : project.length > 0

  const { execute, status, result } = useAction(updateConnection, {
    onSuccess: ({ data }) => {
      if (data?.success) {
        setTimeout(() => {
          window.location.reload()
        }, 1500)
      }
    },
  })

  const { execute: executeTest, status: testStatus } = useAction(testConnection, {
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

  const toggleMetadataField = (id: MetadataFieldId) => {
    setMetadataFields((current) =>
      current.includes(id) ? current.filter((field) => field !== id) : [...current, id],
    )
  }

  const handleClarityEnabledToggle = (checked: boolean) => {
    setClarityEnabled(checked)
    if (checked && selectedClarityRules.length === 0) {
      setSelectedClarityRules(initialClaritySelection)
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

  const handleTest = () => {
    setTestResult(null)
    executeTest({
      organization,
      project,
      ...(patToken ? { patToken } : {}),
    })
  }

  const handleSave = () => {
    setMetadataError(null)
    setClarityError(null)

    if (metadataFields.length === 0) {
      setMetadataError('Select at least one metadata field to display.')
      return
    }

    if (!config && !patToken) {
      setMetadataError('Enter your PAT token to configure Azure DevOps.')
      return
    }

    if ((organizationChanged || projectChanged) && !patToken) {
      setMetadataError('Enter a new PAT token when changing Azure DevOps organization or project.')
      return
    }

    if (clarityEnabled) {
      if (!clarityEndpoint || !clarityDeployment) {
        setClarityError('Provide both the Azure OpenAI endpoint and deployment to enable clarity scoring.')
        return
      }
      if (!config?.clarity_api_key_encrypted && !clarityApiKey) {
        setClarityError('Enter your Azure OpenAI API key to enable clarity scoring.')
        return
      }
      if (selectedClarityRules.length === 0) {
        setClarityError('Select at least one clarity rule to evaluate.')
        return
      }
    }

    execute({
      organization,
      project,
      patToken: patToken || undefined,
      metadataFields,
      clarityEnabled,
      clarityEndpoint: clarityEnabled ? clarityEndpoint : undefined,
      clarityDeployment: clarityEnabled ? clarityDeployment : undefined,
      clarityApiKey: clarityEnabled ? clarityApiKey || undefined : undefined,
      clarityRules: clarityEnabled ? selectedClarityRules : [],
    })
  }

  const isLoading = status === 'executing'
  const isTesting = testStatus === 'executing'
  const clarityFieldsChanged =
    clarityEnabled !== initialClarityEnabled ||
    (clarityEnabled &&
      (clarityEndpoint !== (config?.clarity_endpoint ?? '') ||
        clarityDeployment !== (config?.clarity_deployment ?? '') ||
        clarityApiKey !== '' ||
        !stringArraysEqual(selectedClarityRules, initialClaritySelection)))

  const hasChanges =
    organization !== (config?.organization || '') ||
    project !== (config?.project || '') ||
    patToken !== '' ||
    !arraysEqual(metadataFields, initialMetadata) ||
    clarityFieldsChanged

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Azure DevOps connection</CardTitle>
          <CardDescription>Azure DevOps connection details and credentials used for syncing.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <FormSection title="Azure DevOps details">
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
                placeholder="RegOps Systems"
                disabled={isLoading}
              />
            </FieldBlock>

            <RevealableInput
              id="patToken"
              label="Personal access token"
              value={patToken}
              onChange={(event) => setPatToken(event.target.value)}
              placeholder="••••••••••"
              helpText={`Work Items (Read) scope. Stored securely.${config ? ' Leave blank to keep the saved token.' : ''}`}
              disabled={isLoading}
            />
          </FormSection>

          {testResult && (
            <div
              className={`rounded-md border p-3 text-sm ${
                testResult.success
                  ? 'border-green-200 bg-green-50 text-green-700'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              {testResult.message}
            </div>
          )}

          {result.serverError && (
            <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              {result.serverError}
            </div>
          )}
        </CardContent>
        <CardFooter className="flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={handleTest}
            disabled={
              isTesting ||
              isLoading ||
              !organization ||
              !project ||
              (!patToken && !config)
            }
          >
            {isTesting ? 'Testing…' : 'Test connection'}
          </Button>
          <Button type="button" onClick={handleSave} disabled={isLoading || !organization || !project || !hasChanges}>
            {isLoading ? 'Saving…' : 'Save changes'}
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Metadata shown in review</CardTitle>
          <CardDescription>Choose the Azure DevOps fields reviewers see alongside each work item.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {METADATA_FIELDS.map((field) => (
              <ToggleTile
                key={field.id}
                checked={metadataFields.includes(field.id)}
                title={field.label}
                description={field.description}
                onClick={() => toggleMetadataField(field.id)}
                disabled={isLoading}
              />
            ))}
          </div>
          {metadataError ? <p className="text-xs text-rose-600">{metadataError}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="space-y-2">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <CardTitle>Clarity scoring</CardTitle>
              <CardDescription>Manage Azure OpenAI credentials and the clarity rules used for scoring.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-neutral-600">Enabled</span>
              <Switch
                checked={clarityEnabled}
                onCheckedChange={handleClarityEnabledToggle}
                disabled={isLoading}
                aria-label="Toggle clarity scoring"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {clarityEnabled ? (
            <>
              <FormSection title="Azure OpenAI">
                <div className="grid gap-4 md:grid-cols-2">
                  <FieldBlock id="clarity-endpoint" label="Endpoint URL" required>
                    <Input
                      id="clarity-endpoint"
                      type="url"
                      value={clarityEndpoint}
                      onChange={(event) => setClarityEndpoint(event.target.value)}
                      placeholder="https://your-resource.openai.azure.com/"
                      disabled={isLoading}
                    />
                  </FieldBlock>
                  <FieldBlock id="clarity-deployment" label="Deployment name" required>
                    <Input
                      id="clarity-deployment"
                      value={clarityDeployment}
                      onChange={(event) => setClarityDeployment(event.target.value)}
                      placeholder="gpt-4o-mini"
                      disabled={isLoading}
                    />
                  </FieldBlock>
                </div>
                <RevealableInput
                  id="clarity-api-key"
                  label="API key"
                  value={clarityApiKey}
                  onChange={(event) => setClarityApiKey(event.target.value)}
                  placeholder={config?.clarity_api_key_encrypted ? 'Key stored — enter to replace' : '••••••••••'}
                  helpText="Stored encrypted at rest. Leave blank to keep the current key."
                  disabled={isLoading}
                />
              </FormSection>

              <FormSection
                title="Active clarity rules"
                description="Turn rules on or off to reflect how your team defines a ready story."
              >
                <ul className="divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 dark:divide-neutral-700 dark:border-neutral-700">
                  {clarityRules.map((rule) => {
                    const checked = selectedClarityRules.includes(rule.id)
                    return (
                      <li key={rule.id} className="flex items-start justify-between gap-4 bg-white px-4 py-3 dark:bg-neutral-900">
                        <div>
                          <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">{rule.title}</p>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400">{rule.description}</p>
                        </div>
                        <Switch
                          checked={checked}
                          onCheckedChange={(value) => handleClarityRuleToggle(rule.id, value)}
                          disabled={isLoading}
                          aria-label={`Toggle ${rule.title}`}
                        />
                      </li>
                    )
                  })}
                </ul>
              </FormSection>
            </>
          ) : (
            <p className="text-sm text-neutral-500">
              Clarity scoring is currently disabled. Flip the toggle to connect Azure OpenAI and run automated clarity checks.
            </p>
          )}

          {clarityError ? <p className="text-xs text-rose-600">{clarityError}</p> : null}
        </CardContent>
      </Card>
    </div>
  )
}
