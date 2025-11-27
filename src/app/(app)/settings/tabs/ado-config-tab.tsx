'use client'

import { useMemo, useState } from 'react'
import { useAction } from 'next-safe-action/hooks'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

import { FormSection } from '@/components/form-section'
import { FieldBlock } from '@/components/field-block'
import { FormError } from '@/components/form-error'
import { RevealableInput } from '@/components/revealable-input'
import { ToggleTile } from '@/components/toggle-tile'
import { Button } from '@/components/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/card'
import { Input } from '@/components/input'
import {
  DEFAULT_METADATA_FIELDS,
  METADATA_FIELDS,
  type MetadataFieldId,
  isMetadataFieldId,
} from '@shared/metadata'

import { updateConnection, testConnection } from '../actions'

interface ADOConfigTabProps {
  config: AdoConfiguration | null
}

function arraysEqual(a: MetadataFieldId[], b: MetadataFieldId[]): boolean {
  if (a.length !== b.length) return false
  const aSorted = [...a].sort()
  const bSorted = [...b].sort()
  return aSorted.every((value, index) => value === bSorted[index])
}

export default function ADOConfigTab({ config }: ADOConfigTabProps) {
  const initialMetadata = useMemo<MetadataFieldId[]>(() => {
    const configured = config?.metadata_fields?.filter(isMetadataFieldId)
    if (configured && configured.length > 0) {
      return configured as MetadataFieldId[]
    }
    return DEFAULT_METADATA_FIELDS
  }, [config?.metadata_fields])

  const [organization, setOrganization] = useState(config?.organization || '')
  const [project, setProject] = useState(config?.project || '')
  const [patToken, setPatToken] = useState('')
  const [metadataFields, setMetadataFields] = useState<MetadataFieldId[]>(initialMetadata)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [metadataError, setMetadataError] = useState<string | null>(null)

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

    execute({
      organization,
      project,
      patToken: patToken || undefined,
      metadataFields,
    })
  }

  const isLoading = status === 'executing'
  const isTesting = testStatus === 'executing'

  const hasChanges =
    organization !== (config?.organization || '') ||
    project !== (config?.project || '') ||
    patToken !== '' ||
    !arraysEqual(metadataFields, initialMetadata)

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
              isConfigured={!!config?.pat_token_encrypted}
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
          <FormError error={metadataError} />
        </CardContent>
      </Card>
    </div>
  )
}
