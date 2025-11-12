'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { Label } from '@/components/label'
import { Alert, AlertDescription, AlertTitle } from '@/components/alert'
import { AlertCircle } from 'lucide-react'
import { completeProfile } from './actions'

interface Props {
  user: {
    id: string
    email?: string
    user_metadata?: {
      full_name?: string
      name?: string
      avatar_url?: string
      [key: string]: unknown
    }
  }
}

export function ProfileCompletionClient({ user }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string>()

  // Pre-fill from OAuth provider
  const suggestedName = user.user_metadata?.full_name || user.user_metadata?.name || ''
  const suggestedUsername = user.email?.split('@')[0] || ''

  async function handleSubmit(formData: FormData) {
    setError(undefined)
    startTransition(async () => {
      const result = await completeProfile(formData)
      if (result?.serverError) {
        setError(result.serverError)
      } else {
        router.push('/review')
        router.refresh()
      }
    })
  }

  return (
    <div className="w-full max-w-md space-y-6 rounded-lg bg-white p-8 shadow">
      <div>
        <h1 className="text-2xl font-semibold">Complete Your Profile</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Welcome! Please complete your profile to continue.
        </p>
      </div>

      <form action={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="name">Full Name</Label>
          <Input
            id="name"
            name="name"
            type="text"
            defaultValue={suggestedName}
            required
            placeholder="John Doe"
          />
        </div>

        <div>
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            name="username"
            type="text"
            defaultValue={suggestedUsername}
            required
            placeholder="johndoe"
            pattern="[a-zA-Z0-9_-]+"
          />
          <p className="mt-1 text-xs text-zinc-500">
            Letters, numbers, underscores, and hyphens only.
          </p>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Profile update failed</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? 'Saving...' : 'Continue'}
        </Button>
      </form>
    </div>
  )
}
