'use client'

import { useState } from 'react'
import { useAction } from 'next-safe-action/hooks'
import type { AdoConfiguration } from '@/lib/db/types/settings.types'

import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { InfoBox } from '@/components/info-box'
import { RevealableInput } from '@/components/revealable-input'
import { SettingsCard } from '@/components/settings-card'
import { SettingsRow } from '@/components/settings-row'
import { updateConnection, testConnection } from '../../../actions'

const MAX_ORG_LENGTH = 50
const MAX_PROJECT_LENGTH = 64

interface ConnectionSettingsProps {
  config: AdoConfiguration | null
}

export function ConnectionSettings({ config }: ConnectionSettingsProps) {
  const [organization, setOrganization] = useState(config?.organization || '')
  const [project, setProject] = useState(config?.project || '')
  const [patToken, setPatToken] = useState('')
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)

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

  const handleTest = () => {
    setTestResult(null)
    executeTest({
      organization,
      project,
      ...(patToken ? { patToken } : {}),
    })
  }

  const handleSave = () => {
    if (!config && !patToken) {
      setTestResult({
        success: false,
        message: 'Enter your PAT token to configure Azure DevOps.',
      })
      return
    }

    if ((organizationChanged || projectChanged) && !patToken) {
      setTestResult({
        success: false,
        message: 'Enter a new PAT token when changing organization or project.',
      })
      return
    }

    execute({
      organization,
      project,
      patToken: patToken || undefined,
    })
  }

  const isSaving = status === 'executing'
  const isTesting = testStatus === 'executing'

  const hasChanges =
    organization !== (config?.organization || '') ||
    project !== (config?.project || '') ||
    patToken !== ''

  return (
    <SettingsCard>
      <SettingsRow
        label="Organization"
        description={<>From https://dev.azure.com/<span className="font-medium">your-org</span></>}
      >
        <Input
          id="organization"
          value={organization}
          onChange={(e) => setOrganization(e.target.value)}
          placeholder="your-organization"
          disabled={isSaving}
          maxLength={MAX_ORG_LENGTH}
          autoComplete="off"
        />
      </SettingsRow>

      <SettingsRow label="Project">
        <Input
          id="project"
          value={project}
          onChange={(e) => setProject(e.target.value)}
          placeholder="MyProject"
          disabled={isSaving}
          maxLength={MAX_PROJECT_LENGTH}
          autoComplete="off"
        />
      </SettingsRow>

      <SettingsRow
        label="Personal access token"
        description={config ? 'Leave blank to keep saved token.' : 'Work Items (Read) scope required.'}
      >
        <RevealableInput
          id="patToken"
          value={patToken}
          onChange={(event) => setPatToken(event.target.value)}
          placeholder="••••••••••"
          disabled={isSaving}
          isConfigured={!!config?.pat_token_encrypted}
        />
      </SettingsRow>

      {(testResult || result.serverError) && (
        <div className="py-4 border-b border-border/40 last:border-b-0">
          {testResult && (
            <InfoBox variant={testResult.success ? 'success' : 'error'} showIcon>
              {testResult.message}
            </InfoBox>
          )}
          {result.serverError && (
            <InfoBox variant="error" showIcon>
              {result.serverError}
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
            disabled={isTesting || isSaving || !organization || !project || (!patToken && !config)}
          >
            {isTesting ? 'Testing…' : 'Test connection'}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={isSaving || isTesting || !organization || !project || !hasChanges}
          >
            {isSaving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </SettingsRow>
    </SettingsCard>
  )
}
