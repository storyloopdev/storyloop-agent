'use client'

import { useMemo, useState } from 'react'
import { useAction } from 'next-safe-action/hooks'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

import { FormSection } from '@/components/form-section'
import { FieldBlock } from '@/components/field-block'
import { RevealableInput } from '@/components/revealable-input'
import { ToggleTile } from '@/components/toggle-tile'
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
import type { SuggestionRule, SuggestionRuleId } from '@shared/suggestion/rules'

import { updateConnection, testConnection } from '../actions'

interface ADOConfigTabProps {
  config: AdoConfiguration | null
  suggestionRules: SuggestionRule[]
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

export default function ADOConfigTab({ config, suggestionRules }: ADOConfigTabProps) {
  const initialMetadata = useMemo<MetadataFieldId[]>(() => {
    const configured = config?.metadata_fields?.filter(isMetadataFieldId)
    if (configured && configured.length > 0) {
      return configured as MetadataFieldId[]
    }
    return DEFAULT_METADATA_FIELDS
  }, [config?.metadata_fields])

  const initialSuggestionSelection = useMemo<SuggestionRuleId[]>(() => {
    const validIds = new Set<SuggestionRuleId>(suggestionRules.map((rule) => rule.id))
    const configured = config?.suggestion_rules?.filter((rule): rule is SuggestionRuleId =>
      validIds.has(rule as SuggestionRuleId),
    )
    if (configured && configured.length > 0) {
      return configured
    }
    return suggestionRules.filter((rule) => rule.defaultOn !== false).map((rule) => rule.id)
  }, [suggestionRules, config?.suggestion_rules])

  const initialSuggestionEnabled = Boolean(
    config?.suggestion_endpoint && config?.suggestion_deployment && config?.suggestion_api_key_encrypted,
  )

  const [organization, setOrganization] = useState(config?.organization || '')
  const [project, setProject] = useState(config?.project || '')
  const [patToken, setPatToken] = useState('')
  const [metadataFields, setMetadataFields] = useState<MetadataFieldId[]>(initialMetadata)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [metadataError, setMetadataError] = useState<string | null>(null)
  const [suggestionEnabled, setSuggestionEnabled] = useState(initialSuggestionEnabled)
  const [suggestionEndpoint, setSuggestionEndpoint] = useState(config?.suggestion_endpoint ?? '')
  const [suggestionDeployment, setSuggestionDeployment] = useState(config?.suggestion_deployment ?? '')
  const [suggestionApiKey, setSuggestionApiKey] = useState('')
  const [selectedSuggestionRules, setSelectedSuggestionRules] = useState<SuggestionRuleId[]>(initialSuggestionSelection)
  const [suggestionError, setSuggestionError] = useState<string | null>(null)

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

  const handleSuggestionEnabledToggle = (checked: boolean) => {
    setSuggestionEnabled(checked)
    if (checked && selectedSuggestionRules.length === 0) {
      setSelectedSuggestionRules(initialSuggestionSelection)
    }
  }

  const handleSuggestionRuleToggle = (id: SuggestionRuleId, checked: boolean) => {
    setSelectedSuggestionRules((current) => {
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
    setSuggestionError(null)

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

    if (suggestionEnabled) {
      if (!suggestionEndpoint || !suggestionDeployment) {
        setSuggestionError('Provide both the Azure OpenAI endpoint and deployment to enable suggestion scoring.')
        return
      }
      if (!config?.suggestion_api_key_encrypted && !suggestionApiKey) {
        setSuggestionError('Enter your Azure OpenAI API key to enable suggestion scoring.')
        return
      }
      if (selectedSuggestionRules.length === 0) {
        setSuggestionError('Select at least one suggestion rule to evaluate.')
        return
      }
    }

    execute({
      organization,
      project,
      patToken: patToken || undefined,
      metadataFields,
      suggestionEnabled,
      suggestionEndpoint: suggestionEnabled ? suggestionEndpoint : undefined,
      suggestionDeployment: suggestionEnabled ? suggestionDeployment : undefined,
      suggestionApiKey: suggestionEnabled ? suggestionApiKey || undefined : undefined,
      suggestionRules: suggestionEnabled ? selectedSuggestionRules : [],
    })
  }

  const isLoading = status === 'executing'
  const isTesting = testStatus === 'executing'
  const suggestionFieldsChanged =
    suggestionEnabled !== initialSuggestionEnabled ||
    (suggestionEnabled &&
      (suggestionEndpoint !== (config?.suggestion_endpoint ?? '') ||
        suggestionDeployment !== (config?.suggestion_deployment ?? '') ||
        suggestionApiKey !== '' ||
        !stringArraysEqual(selectedSuggestionRules, initialSuggestionSelection)))

  const hasChanges =
    organization !== (config?.organization || '') ||
    project !== (config?.project || '') ||
    patToken !== '' ||
    !arraysEqual(metadataFields, initialMetadata) ||
    suggestionFieldsChanged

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
              <CardTitle>Suggestion scoring</CardTitle>
              <CardDescription>Manage Azure OpenAI credentials and the suggestion rules used for scoring.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-neutral-600">Enabled</span>
              <Switch
                checked={suggestionEnabled}
                onCheckedChange={handleSuggestionEnabledToggle}
                disabled={isLoading}
                aria-label="Toggle suggestion scoring"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {suggestionEnabled ? (
            <>
              <FormSection title="Azure OpenAI">
                <div className="grid gap-4 md:grid-cols-2">
                  <FieldBlock id="suggestion-endpoint" label="Endpoint URL" required>
                    <Input
                      id="suggestion-endpoint"
                      type="url"
                      value={suggestionEndpoint}
                      onChange={(event) => setSuggestionEndpoint(event.target.value)}
                      placeholder="https://your-resource.openai.azure.com/"
                      disabled={isLoading}
                    />
                  </FieldBlock>
                  <FieldBlock id="suggestion-deployment" label="Deployment name" required>
                    <Input
                      id="suggestion-deployment"
                      value={suggestionDeployment}
                      onChange={(event) => setSuggestionDeployment(event.target.value)}
                      placeholder="gpt-4o-mini"
                      disabled={isLoading}
                    />
                  </FieldBlock>
                </div>
                <RevealableInput
                  id="suggestion-api-key"
                  label="API key"
                  value={suggestionApiKey}
                  onChange={(event) => setSuggestionApiKey(event.target.value)}
                  placeholder={config?.suggestion_api_key_encrypted ? 'Key stored - enter to replace' : '••••••••••'}
                  helpText="Stored encrypted at rest. Leave blank to keep the current key."
                  disabled={isLoading}
                />
              </FormSection>

              <FormSection
                title="Active suggestion rules"
                description="Turn rules on or off to reflect how your team defines a ready story."
              >
                <ul className="divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 dark:divide-neutral-700 dark:border-neutral-700">
                  {suggestionRules.map((rule) => {
                    const checked = selectedSuggestionRules.includes(rule.id)
                    return (
                      <li key={rule.id} className="flex items-start justify-between gap-4 bg-white px-4 py-3 dark:bg-neutral-900">
                        <div>
                          <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">{rule.title}</p>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400">{rule.description}</p>
                        </div>
                        <Switch
                          checked={checked}
                          onCheckedChange={(value) => handleSuggestionRuleToggle(rule.id, value)}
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
              Suggestion scoring is currently disabled. Flip the toggle to connect Azure OpenAI and run automated suggestion checks.
            </p>
          )}

          {suggestionError ? <p className="text-xs text-rose-600">{suggestionError}</p> : null}
        </CardContent>
      </Card>
    </div>
  )
}
