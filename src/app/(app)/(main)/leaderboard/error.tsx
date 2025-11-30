'use client'

import { useEffect } from 'react'
import { Button } from '@/components/button'

interface LeaderboardErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function LeaderboardError({ error, reset }: LeaderboardErrorProps) {
  useEffect(() => {
    console.error('Leaderboard page error', error)
  }, [error])

  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-xl flex-col items-center justify-center gap-6 text-center">
      <h1 className="text-2xl font-semibold text-neutral-900">Leaderboard Error</h1>
      <p className="text-sm text-neutral-600">
        We could not load the leaderboard. Please try again in a moment.
      </p>
      <Button onClick={reset} className="px-6">
        Try again
      </Button>
    </div>
  )
}
