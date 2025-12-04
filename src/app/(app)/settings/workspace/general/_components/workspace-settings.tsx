'use client'

/**
 * WorkspaceSettings - Client Component
 *
 * Must be client: uses useActionState hook for form state management
 * and useRouter for page refresh after successful update.
 *
 * Uses Next.js recommended pattern: useActionState + form action
 */

import { useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'

import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { InfoBox } from '@/components/info-box'
import { SettingsCard } from '@/app/(app)/settings/_components/settings-card'
import { SettingsRow } from '@/app/(app)/settings/_components/settings-row'
import {
  updateWorkspaceAction,
  type UpdateWorkspaceState,
} from '@/app/(app)/workspaces/actions'

interface WorkspaceSettingsProps {
  initialName: string
}

const initialState: UpdateWorkspaceState = {
  success: false,
  message: undefined,
  name: undefined,
}

export function WorkspaceSettings({ initialName }: WorkspaceSettingsProps) {
  const router = useRouter()
  const [currentName, setCurrentName] = useState(initialName)

  const [state, formAction, isPending] = useActionState(
    updateWorkspaceAction,
    initialState
  )

  // Refresh page after successful update
  useEffect(() => {
    if (state.success) {
      router.refresh()
    }
  }, [state.success, router])

  // Track input changes for button disabled state
  const hasChanges = currentName.trim() !== initialName

  return (
    <form action={formAction} noValidate>
      <SettingsCard>
        <SettingsRow
          label="Workspace name"
          description="The workspace name will be visible to all members"
        >
          <Input
            id="name"
            name="name"
            type="text"
            defaultValue={initialName}
            onChange={(e) => setCurrentName(e.target.value)}
            disabled={isPending}
            required
            minLength={2}
            maxLength={100}
            autoComplete="off"
            aria-required="true"
            aria-invalid={!state.success && !!state.message}
          />
        </SettingsRow>

        {state.message && (
          <div className="py-4 border-b border-border/40 last:border-b-0">
            <InfoBox variant={state.success ? 'success' : 'error'} showIcon>
              {state.message}
            </InfoBox>
          </div>
        )}

        <SettingsRow label="" fullWidth>
          <div className="flex justify-end gap-3">
            <Button type="submit" size="sm" disabled={isPending || !hasChanges}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save
            </Button>
          </div>
        </SettingsRow>
      </SettingsCard>
    </form>
  )
}
