'use client'

import { useEffect } from 'react'
import { AlertTriangle } from 'lucide-react'

import { Button } from '@/components/button'
import { CenteredLayout } from '@/components/centered-layout'
import { IconCircle } from '@/components/icon-circle'
import { Heading, Text } from '@/components/typography'

interface SettingsErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function SettingsError({ error, reset }: SettingsErrorProps) {
  useEffect(() => {
    console.error('Settings page error:', error)
  }, [error])

  return (
    <CenteredLayout background="muted">
      <div className="bg-white rounded-lg shadow-sm p-8">
        <div className="flex flex-col items-center text-center space-y-6">
          <IconCircle icon={AlertTriangle} variant="error" size="lg" />

          <div className="space-y-2">
            <Heading level="page">Failed to Load Settings</Heading>
            <Text variant="secondary">
              We couldn&apos;t load your configuration. This might be due to a database connection issue
              or missing setup data.
            </Text>
          </div>

          <div className="flex flex-col gap-3 w-full">
            <Button onClick={reset} className="w-full">
              Try again
            </Button>
            <a
              href="/review"
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Back to Review
            </a>
          </div>
        </div>
      </div>
    </CenteredLayout>
  )
}
