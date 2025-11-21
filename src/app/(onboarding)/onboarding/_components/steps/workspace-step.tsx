'use client'

import { useState } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { Label } from '@/components/label'
import { Alert, AlertDescription } from '@/components/alert'
import { AlertCircle, Building2, ArrowRight } from 'lucide-react'
import { createWorkspaceAction } from '@/app/(app)/workspaces/actions'
import type { SetupStepProps } from '@/lib/onboarding/types'

export function WorkspaceStep({ onComplete }: SetupStepProps) {
  const [name, setName] = useState('')

  const { execute, status, result } = useAction(createWorkspaceAction, {
    onSuccess: () => {
      // After workspace creation, advance wizard
      onComplete()
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim() || name.length < 2) {
      return
    }

    execute({ name: name.trim() })
  }

  const isPending = status === 'executing'
  const error = result?.serverError || (result?.validationErrors?.name as string[] | undefined)?.[0]

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      {/* Header section */}
      <div className="border-b border-neutral-200 px-6 py-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-neutral-900">Create your workspace</h1>
          <p className="text-sm text-neutral-600">
            Set up your team&apos;s workspace. You&apos;ll be able to invite members later.
          </p>
        </div>
      </div>

      {/* Form section */}
      <form onSubmit={handleSubmit} className="px-6 py-6" noValidate>
        <div className="space-y-6">
          {/* Workspace name field */}
          <div className="space-y-2">
            <Label htmlFor="workspaceName" className="text-sm font-medium text-neutral-900">
              Workspace name <span className="text-red-500" aria-label="required">*</span>
            </Label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3" aria-hidden="true">
                <Building2 className="h-4 w-4 text-neutral-400" />
              </div>
              <Input
                id="workspaceName"
                name="workspaceName"
                type="text"
                placeholder="Design Team"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isPending}
                autoFocus
                className="pl-9"
                required
                aria-required="true"
                aria-invalid={!!error}
                aria-describedby="workspace-help"
              />
            </div>
            <p id="workspace-help" className="text-xs text-neutral-500">
              Choose a name for your workspace. A unique URL will be generated automatically.
            </p>
          </div>

          {/* Error message */}
          {error && (
            <Alert id="workspace-error" variant="destructive" role="alert" aria-live="polite">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Submit button */}
          <div className="pt-2">
            <Button
              type="submit"
              className="w-full"
              disabled={isPending || !name.trim()}
              size="lg"
            >
              {isPending ? (
                <>
                  <span className="mr-2">Creating workspace...</span>
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
            <p className="mt-3 text-center text-xs text-neutral-500">
              Next: Configure your setup
            </p>
          </div>
        </div>
      </form>
    </div>
  )
}
