'use client'

/**
 * ConnectionSettings - Client Component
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
  updateConnection,
  testConnection,
  type UpdateADOConnectionState,
} from '../../../actions'

const MAX_ORG_LENGTH = 50
const MAX_PROJECT_LENGTH = 64

interface ConnectionSettingsProps {
  config: AdoConfiguration | null
}

const initialState: UpdateADOConnectionState = {
  success: false,
  message: undefined,
  organization: undefined,
  project: undefined,
}

export function ConnectionSettings({ config }: ConnectionSettingsProps) {
  // Track input values for hasChanges calculation and test action
  const [organization, setOrganization] = useState(config?.organization || '')
  const [project, setProject] = useState(config?.project || '')
  const [patToken, setPatToken] = useState('')
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)

  // useActionState for Save (form submission with progressive enhancement)
  const [state, formAction, isPending] = useActionState(updateConnection, initialState)

  // useAction for Test (imperative button click)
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
      organization,
      project,
      ...(patToken ? { patToken } : {}),
    })
  }

  const isTesting = testStatus === 'executing'
  const hasChanges =
    organization !== (config?.organization || '') ||
    project !== (config?.project || '') ||
    patToken !== ''

  return (
    <form action={formAction} noValidate>
      <SettingsCard>
        <SettingsRow
          label="Organization"
          description={<>From https://dev.azure.com/<span className="font-medium">your-org</span></>}
        >
          <Input
            id="organization"
            name="organization"
            value={organization}
            onChange={(e) => {
              setOrganization(e.target.value)
              setTestResult(null)
            }}
            placeholder="your-organization"
            disabled={isPending}
            maxLength={MAX_ORG_LENGTH}
            autoComplete="off"
          />
        </SettingsRow>

        <SettingsRow label="Project">
          <Input
            id="project"
            name="project"
            value={project}
            onChange={(e) => {
              setProject(e.target.value)
              setTestResult(null)
            }}
            placeholder="MyProject"
            disabled={isPending}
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
            name="patToken"
            value={patToken}
            onChange={(event) => {
              setPatToken(event.target.value)
              setTestResult(null)
            }}
            placeholder="••••••••••"
            disabled={isPending}
            isConfigured={!!config?.pat_token_encrypted}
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
              disabled={isTesting || isPending || !organization || !project || (!patToken && !config)}
            >
              {isTesting ? 'Testing…' : 'Test connection'}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isPending || isTesting || !organization || !project || !hasChanges}
            >
              {isPending ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </SettingsRow>
      </SettingsCard>
    </form>
  )
}
