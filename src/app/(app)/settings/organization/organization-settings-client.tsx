'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/card'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { Label } from '@/components/label'
import { Alert, AlertDescription } from '@/components/alert'
import { AlertCircle, Loader2 } from 'lucide-react'
import { updateOrganizationAction } from '@/app/(app)/organizations/actions'

interface OrganizationSettingsClientProps {
  initialName: string
}

export function OrganizationSettingsClient({
  initialName,
}: OrganizationSettingsClientProps) {
  const [name, setName] = useState(initialName)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (name.trim() === initialName) {
      return
    }

    startTransition(async () => {
      try {
        const result = await updateOrganizationAction({ name: name.trim() })
        if (result?.data) {
          setSuccess('Organization name updated')
          router.refresh()
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to update organization')
      }
    })
  }

  const hasChanges = name.trim() !== initialName

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Organization settings</h1>
        <p className="text-muted-foreground">
          Manage your organization details
        </p>
      </div>

      {error && (
        <Alert variant="destructive" role="alert" aria-live="polite">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert role="status" aria-live="polite">
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Organization details</CardTitle>
          <CardDescription>
            Update your organization name
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpdate} className="space-y-6" noValidate>
            <div className="space-y-2">
              <Label htmlFor="name">
                Organization name <span className="text-red-500" aria-label="required">*</span>
              </Label>
              <Input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isPending}
                required
                minLength={2}
                maxLength={100}
                aria-required="true"
                aria-invalid={!!error}
              />
              <p className="text-xs text-muted-foreground">
                The organization name will be visible to all members
              </p>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={isPending || !hasChanges}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save changes
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
