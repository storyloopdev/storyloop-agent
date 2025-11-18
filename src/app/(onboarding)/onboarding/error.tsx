'use client'

import { useEffect } from 'react'
import { Button } from '@/components/button'

interface OnboardingErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function OnboardingError({ error, reset }: OnboardingErrorProps) {
  useEffect(() => {
    console.error('Onboarding page error', error)
  }, [error])

  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-xl flex-col items-center justify-center gap-6 text-center">
      <h1 className="text-2xl font-semibold text-neutral-900">Setup Error</h1>
      <p className="text-sm text-neutral-600">
        We encountered an error during workspace setup. Please try again or contact support if the problem persists.
      </p>
      <Button onClick={reset} className="px-6">
        Try again
      </Button>
    </div>
  )
}
