'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/button'

interface InvitationErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function InvitationError({ error, reset }: InvitationErrorProps) {
  useEffect(() => {
    console.error('Invitation page error', error)
  }, [error])

  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-xl flex-col items-center justify-center gap-6 text-center">
      <h1 className="text-2xl font-semibold text-neutral-900">Invitation Error</h1>
      <p className="text-sm text-neutral-600">
        We encountered an error processing this invitation. The invitation may be invalid, expired, or already accepted.
      </p>
      <div className="flex gap-3">
        <Button onClick={reset} variant="outline">
          Try again
        </Button>
        <Link href="/login">
          <Button>Back to Login</Button>
        </Link>
      </div>
    </div>
  )
}
