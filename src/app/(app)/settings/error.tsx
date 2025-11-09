'use client'

import { useEffect } from 'react'

import { Button } from '@/components/ui/button'

interface SettingsErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function SettingsError({ error, reset }: SettingsErrorProps) {
  useEffect(() => {
    console.error('Settings page error:', error)
  }, [error])

  return (
    <div className="min-h-screen bg-zinc-100 flex items-center justify-center p-4">
      <div className="mx-auto w-full max-w-md">
        <div className="bg-white rounded-lg shadow-sm p-8">
          <div className="flex flex-col items-center text-center space-y-6">
            <div className="rounded-full bg-red-100 p-3 dark:bg-red-900/20">
              <svg
                className="h-6 w-6 text-red-600 dark:text-red-400"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                />
              </svg>
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
                Failed to Load Settings
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                We couldn&apos;t load your configuration. This might be due to a database connection issue
                or missing setup data.
              </p>
            </div>

            <div className="flex flex-col gap-3 w-full">
              <Button onClick={reset} className="w-full">
                Try again
              </Button>
              <a
                href="/review"
                className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                Back to Review
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
