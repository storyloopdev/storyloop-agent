'use client'

import { useRouter } from 'next/navigation'

import { Stack } from '@/components/layout'
import { Heading, Text } from '@/components/typography'
import { HealthCheck } from './health-check'

/**
 * Shown when there are no candidates to review.
 * Displays health check to verify connections and allow retry.
 */
export function ReviewEmptyState() {
  const router = useRouter()

  const handleContinue = () => {
    // Refresh the page to check for new candidates
    router.refresh()
  }

  return (
    <Stack gap={6} align="center" className="w-full max-w-2xl py-8">
      <Stack gap={2} align="center" className="text-center">
        <Heading level="page">Nothing to review</Heading>
        <Text variant="muted">
          Let&apos;s verify your connections are working.
        </Text>
      </Stack>
      <HealthCheck onRetry={handleContinue} />
    </Stack>
  )
}
