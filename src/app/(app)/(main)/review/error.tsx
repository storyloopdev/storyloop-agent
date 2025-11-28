'use client'

import { useEffect } from 'react'

import { Stack } from '@/components/layout'
import { Heading, Text } from '@/components/typography'
import { HealthCheck } from './_components/health-check'

interface ReviewErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function ReviewError({ error, reset }: ReviewErrorProps) {
  useEffect(() => {
    console.error('Review page error', error)
  }, [error])

  return (
    <div className="flex w-full flex-1 justify-center py-8">
      <Stack gap={6} align="center" className="w-full max-w-2xl">
        <Stack gap={2} align="center" className="text-center">
          <Heading level="page">Something went off-track</Heading>
          <Text variant="muted">
            We couldn&apos;t load the next work item. Let&apos;s check the connections.
          </Text>
        </Stack>
        <HealthCheck onRetry={reset} />
      </Stack>
    </div>
  )
}

