'use client'

import { useEffect } from 'react'

import { Button } from '@/components/button'

interface ReviewErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function ReviewError({ error, reset }: ReviewErrorProps) {
  useEffect(() => {
    console.error('Review page error', error)
  }, [error])

  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-xl flex-col items-center justify-center gap-6 text-center">
      <h1 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100">Something went off-track</h1>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        We couldn’t load the next work item. Please try again in a moment.
      </p>
      <Button onClick={reset} className="px-6">
        Try again
      </Button>
    </div>
  )
}

