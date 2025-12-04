'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAction } from 'next-safe-action/hooks'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/dialog'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { Label } from '@/components/label'
import { Alert, AlertDescription } from '@/components/alert'
import { AlertCircle } from 'lucide-react'
import { createWorkspaceAction } from '@/app/(app)/workspaces/actions'

interface CreateWorkspaceDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreateWorkspace: (name: string) => void
}

export function CreateWorkspaceDialog({
  open,
  onOpenChange,
  onCreateWorkspace,
}: CreateWorkspaceDialogProps) {
  const [name, setName] = useState('')
  const router = useRouter()

  const { execute, status, result } = useAction(createWorkspaceAction, {
    onSuccess: (data) => {
      setName('')
      onOpenChange(false)
      // Use the workspace name from the server response to avoid stale closure
      onCreateWorkspace(data.name)
      router.refresh()
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const trimmedName = name.trim()

    if (!trimmedName) {
      return
    }

    if (trimmedName.length < 2) {
      return
    }

    execute({ name: trimmedName })
  }
  
  const isPending = status === 'executing'
  const error = result?.serverError || (result?.validationErrors?.name as string[] | undefined)?.[0]

  const handleCancel = () => {
    setName('')
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create workspace</DialogTitle>
          <DialogDescription>
            Create a new workspace to collaborate with your team.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">
                Workspace name <span className="text-red-500" aria-label="required">*</span>
              </Label>
              <Input
                id="name"
                placeholder="Design Team"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isPending}
                autoFocus
                required
                aria-required="true"
                aria-invalid={!!error}
                aria-describedby={error ? 'workspace-error' : 'workspace-help'}
              />
              <p id="workspace-help" className="text-sm text-muted-foreground">
                A unique URL will be generated from this name.
              </p>
            </div>
            {error && (
              <Alert id="workspace-error" variant="destructive" role="alert" aria-live="polite">
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Creating...' : 'Create workspace'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
