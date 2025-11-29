'use client'

import { useRouter } from 'next/navigation'
import { AlertCircle, Settings } from 'lucide-react'
import Link from 'next/link'

import { Stack } from '@/components/layout'
import { Heading, Text } from '@/components/typography'
import { Button } from '@/components/button'
import { HealthCheck } from './health-check'
import type { GetNextCandidateResult } from '@shared/feed'

interface ReviewDiagnosticProps {
  result: Exclude<GetNextCandidateResult, { status: 'success' }>
}

/**
 * Shown when there's a configuration issue or retrieval error.
 * Displays health check prominently to help diagnose the problem.
 */
export function ReviewDiagnostic({ result }: ReviewDiagnosticProps) {
  const router = useRouter()

  const handleRetry = () => {
    router.refresh()
  }

  const isConfigIssue = result.status === 'empty' && result.reason === 'no_fields_configured'
  const isError = result.status === 'error'

  return (
    <Stack gap={6} align="center" className="w-full max-w-2xl py-8">
      <Stack gap={3} align="center" className="text-center">
        <div className="rounded-full bg-amber-100 p-3 dark:bg-amber-900/30">
          <AlertCircle className="h-6 w-6 text-amber-600 dark:text-amber-400" />
        </div>
        <Heading level="page">
          {isConfigIssue ? 'Setup Required' : 'Unable to Load Items'}
        </Heading>
        <Text variant="muted" className="max-w-md">
          {isConfigIssue
            ? 'Review fields need to be configured before you can start reviewing work items.'
            : isError
              ? result.error
              : 'Something went wrong while loading items for review.'}
        </Text>
        {isConfigIssue && (
          <Button asChild className="mt-2">
            <Link href="/settings/ado">
              <Settings className="mr-2 h-4 w-4" />
              Configure Review Fields
            </Link>
          </Button>
        )}
      </Stack>

      <div className="w-full border-t pt-6">
        <Text variant="muted" className="mb-4 text-center text-xs uppercase tracking-wide">
          System Diagnostics
        </Text>
        <HealthCheck onRetry={handleRetry} />
      </div>
    </Stack>
  )
}
