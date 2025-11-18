'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { Label } from '@/components/label'
import { AlertTriangle, User, AtSign, ArrowRight } from 'lucide-react'
import { completeProfile } from './actions'
import { cn } from '@shared/utils'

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
  hasWorkspace?: boolean
}

export function ProfileCompletionClient({ user, hasWorkspace = false }: Props) {
  const actualHasWorkspace = hasWorkspace
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string>()

  // Controlled form state - initialize from OAuth provider data
  const [name, setName] = useState(user.user_metadata?.full_name || user.user_metadata?.name || '')
  const [username, setUsername] = useState(user.email?.split('@')[0] || '')

  // Extract display name for welcome message
  const displayName = user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'there'

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    setError(undefined)
    startTransition(async () => {
      try {
        const result = await completeProfile({ name, username })

        // Check for any errors from next-safe-action
        if (result?.serverError) {
          const errorMessage = typeof result.serverError === 'string'
            ? result.serverError
            : 'Profile update failed'
          setError(errorMessage)
          return
        }

        if (result?.validationErrors) {
          // Extract the first validation error message
          const validationErrors = result.validationErrors as Record<string, unknown>
          const firstErrorField = Object.keys(validationErrors)[0]
          const firstErrorValue = validationErrors[firstErrorField]

          let errorMessage = 'Validation error'
          if (firstErrorValue && typeof firstErrorValue === 'object' && firstErrorValue !== null && '_errors' in firstErrorValue) {
            const zodError = firstErrorValue as { _errors?: string[] }
            errorMessage = zodError._errors?.[0] || errorMessage
          } else if (Array.isArray(firstErrorValue)) {
            errorMessage = String(firstErrorValue[0])
          } else if (typeof firstErrorValue === 'string') {
            errorMessage = firstErrorValue
          }

          setError(errorMessage)
          return
        }

        // Success - redirect based on whether user has workspace
        // Use the fresh hasWorkspace value from the server response
        // Invited users go directly to app, new users need to complete onboarding
        const userhasWorkspace = result.data?.hasWorkspace ?? false

        if (userhasWorkspace) {
          router.push('/review')
        } else {
          router.push('/onboarding')
        }
      } catch (err) {
        const errorMessage = err instanceof Error
          ? err.message
          : typeof err === 'string'
            ? err
            : 'An unexpected error occurred'
        setError(errorMessage)
      }
    })
  }

  return (
    <div className="w-full max-w-lg">
      {/* Progress indicator - only show for new users going through onboarding */}
      {!actualHasWorkspace && (
        <div className="mb-8 flex items-center justify-center gap-2" role="group" aria-label="Setup progress: Step 1 of 3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900 text-sm font-medium text-white" aria-current="step" aria-label="Step 1: Complete profile (current)">
            1
          </div>
          <div className="h-px w-12 bg-neutral-200" aria-hidden="true" />
          <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-neutral-300 bg-white text-sm font-medium text-neutral-400" aria-label="Step 2: Workspace">
            2
          </div>
          <div className="h-px w-12 bg-neutral-200" aria-hidden="true" />
          <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-neutral-300 bg-white text-sm font-medium text-neutral-400" aria-label="Step 3: Setup">
            3
          </div>
        </div>
      )}

      {/* Main card */}
      <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
        {/* Header section */}
        <div className="border-b border-neutral-200 px-6 py-6">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold text-neutral-900">
              Welcome{displayName !== 'there' ? `, ${displayName.split(' ')[0]}` : ''}!
            </h1>
            <p className="text-sm text-neutral-600">
              Let&apos;s set up your account. This will only take a moment.
            </p>
          </div>
        </div>

        {/* Form section */}
        <form onSubmit={handleSubmit} className="px-6 py-6" noValidate>
          <div className="space-y-6">
            {/* Full Name field */}
            <div className="space-y-2">
              <Label htmlFor="name" className="text-sm font-medium text-neutral-900">
                Full Name <span className="text-red-500" aria-label="required">*</span>
              </Label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3" aria-hidden="true">
                  <User className="h-4 w-4 text-neutral-400" />
                </div>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  autoComplete="name"
                  className={cn(
                    'pl-9',
                    error && 'border-red-300 focus-visible:outline-red-400'
                  )}
                  required
                  aria-required="true"
                  aria-invalid={!!error}
                  aria-describedby="name-help"
                />
              </div>
              <p id="name-help" className="text-xs text-neutral-500">
                This is how your name will appear to others in the platform.
              </p>
            </div>

            {/* Username field */}
            <div className="space-y-2">
              <Label htmlFor="username" className="text-sm font-medium text-neutral-900">
                Username <span className="text-red-500" aria-label="required">*</span>
              </Label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3" aria-hidden="true">
                  <AtSign className="h-4 w-4 text-neutral-400" />
                </div>
                <Input
                  id="username"
                  name="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="johndoe"
                  autoComplete="username"
                  className={cn(
                    'pl-9',
                    error && 'border-red-300 focus-visible:outline-red-400'
                  )}
                  required
                  aria-required="true"
                  aria-invalid={!!error}
                  aria-describedby="username-help"
                />
              </div>
              <p id="username-help" className="text-xs text-neutral-500">
                Choose a unique username. Letters, numbers, underscores, and hyphens only.
              </p>
            </div>

            {/* Error message */}
            {error && (
              <div role="alert" aria-live="polite" className="border border-red-200 bg-red-50/50 px-4 py-3">
                <div className="flex items-start gap-3">
                  <div className="shrink-0 mt-0.5 text-red-700" aria-hidden="true">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium mb-1 text-neutral-900">
                      Please check your information
                    </div>
                    <div className="text-sm text-neutral-900">
                      {error}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Submit button */}
            <div className="pt-2">
              <Button
                type="submit"
                className="w-full"
                disabled={isPending || !name.trim() || !username.trim()}
                size="lg"
              >
                {isPending ? (
                  <>
                    <span className="mr-2">Setting up...</span>
                  </>
                ) : (
                  <>
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
              {!actualHasWorkspace && (
                <p className="mt-3 text-center text-xs text-neutral-500">
                  Next: Set up your workspace
                </p>
              )}
            </div>
          </div>
        </form>
      </div>

      {/* Help text */}
      <p className="mt-6 text-center text-xs text-neutral-500">
        Need help? Contact your workspace administrator.
      </p>
    </div>
  )
}

