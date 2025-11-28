'use client'

import { useEffect, useRef } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { Database, Cloud, Bot, FileText } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/card'
import { Inline } from '@/components/layout'
import { Button } from '@/components/button'
import { cn } from '@/lib/utils'
import {
  checkDatabase,
  checkAdoConnection,
  checkOpenAIConnection,
  checkReviewFieldsConfig,
} from '../health-actions'

type CheckState = 'idle' | 'checking' | 'success' | 'error' | 'skipped'

// Status configuration (like status-header.tsx pattern)
const checkStatusConfig = {
  idle: {
    dotColor: 'bg-neutral-300',
    textColor: 'text-neutral-600',
    bgColor: '',
    label: 'Not checked',
  },
  checking: {
    dotColor: 'bg-blue-500',
    textColor: 'text-blue-600',
    bgColor: '',
    label: 'Checking...',
  },
  success: {
    dotColor: 'bg-green-500',
    textColor: 'text-green-600',
    bgColor: 'bg-green-50/50 dark:bg-green-950/20',
    label: 'Connected',
  },
  error: {
    dotColor: 'bg-red-500',
    textColor: 'text-red-600',
    bgColor: 'bg-red-50/50 dark:bg-red-950/20',
    label: 'Failed',
  },
  skipped: {
    dotColor: 'bg-neutral-300',
    textColor: 'text-neutral-500',
    bgColor: '',
    label: 'Not configured',
  },
}

// Helper to determine check state from action status + result
function getCheckState(
  status: string,
  result?: { data?: { success?: boolean; skipped?: boolean } }
): CheckState {
  if (status === 'executing') return 'checking'
  if (status === 'idle') return 'idle'
  if (result?.data?.skipped) return 'skipped'
  if (result?.data?.success) return 'success'
  if (status === 'hasSucceeded' && result?.data?.success === false) return 'error'
  if (status === 'hasErrored') return 'error'
  return 'idle'
}

// Individual check row - follows WorkerCard pattern
interface HealthCheckRowProps {
  icon: LucideIcon
  label: string
  description: string
  status: string
  result?: {
    data?: { success?: boolean; skipped?: boolean; message?: string }
    serverError?: string
  }
  onRetry: () => void
}

function HealthCheckRow({
  icon: Icon,
  label,
  description,
  status,
  result,
  onRetry,
}: HealthCheckRowProps) {
  const checkState = getCheckState(status, result)
  const config = checkStatusConfig[checkState]
  const isChecking = status === 'executing'
  const errorMessage = result?.serverError || result?.data?.message

  // Track if there was a previous error (result persists between executions)
  const hadPreviousError = result?.data?.success === false || Boolean(result?.serverError)

  // Show retry button ONLY if:
  // 1. Currently in error state (show "Retry")
  // 2. Currently retrying after an error (show "Retrying...")
  // NOT during initial check when result is undefined
  const showRetryButton = checkState === 'error' || (isChecking && hadPreviousError)

  return (
    <div
      className={cn('rounded-lg border transition-colors', config.bgColor)}
    >
      {/* Main row */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {/* Status dot - consistent size, color indicates state */}
          <span className={cn('h-2 w-2 shrink-0 rounded-full', config.dotColor)} />

          {/* Icon + Label */}
          <Icon className="h-5 w-5 shrink-0 text-neutral-500" />
          <div className="min-w-0 flex-1">
            <span className="text-sm font-medium">{label}</span>
            <div className="text-xs text-neutral-500">{description}</div>
          </div>
        </div>

        {/* Status + Action */}
        <div className="ml-4 flex shrink-0 items-center gap-3">
          <span className={cn('text-xs font-medium', config.textColor)}>
            {config.label}
          </span>

          {/* Per-item retry button - show on error, with text change when retrying */}
          {showRetryButton && (
            <Button
              size="sm"
              variant="outline"
              onClick={onRetry}
              disabled={isChecking}
            >
              {isChecking ? 'Retrying...' : 'Retry'}
            </Button>
          )}
        </div>
      </div>

      {/* Error detail row (like WorkerCard settings row) */}
      {checkState === 'error' && errorMessage && (
        <div
          className="border-t px-4 pb-3 pt-2"
          role="alert"
          aria-live="assertive"
        >
          <p className="text-xs text-red-600 dark:text-red-400">{errorMessage}</p>
        </div>
      )}
    </div>
  )
}

interface HealthCheckProps {
  onRetry: () => void
}

export function HealthCheck({ onRetry }: HealthCheckProps) {
  const {
    execute: executeDbCheck,
    status: dbStatus,
    result: dbResult,
  } = useAction(checkDatabase)

  const {
    execute: executeAdoCheck,
    status: adoStatus,
    result: adoResult,
  } = useAction(checkAdoConnection)

  const {
    execute: executeOpenAICheck,
    status: openAIStatus,
    result: openAIResult,
  } = useAction(checkOpenAIConnection)

  const {
    execute: executeReviewFieldsCheck,
    status: reviewFieldsStatus,
    result: reviewFieldsResult,
  } = useAction(checkReviewFieldsConfig)

  // Track if initial checks have run (prevents re-running when execute functions change)
  const hasRunInitialChecks = useRef(false)

  // Run checks once on mount
  useEffect(() => {
    if (hasRunInitialChecks.current) return
    hasRunInitialChecks.current = true
    executeDbCheck()
    executeAdoCheck()
    executeOpenAICheck()
    executeReviewFieldsCheck()
  }, [executeDbCheck, executeAdoCheck, executeOpenAICheck, executeReviewFieldsCheck])

  const dbState = getCheckState(dbStatus, dbResult)
  const adoState = getCheckState(adoStatus, adoResult)
  const openAIState = getCheckState(openAIStatus, openAIResult)
  const reviewFieldsState = getCheckState(reviewFieldsStatus, reviewFieldsResult)

  // Compute overall status for summary
  const allComplete =
    dbStatus !== 'executing' &&
    adoStatus !== 'executing' &&
    openAIStatus !== 'executing' &&
    reviewFieldsStatus !== 'executing' &&
    dbStatus !== 'idle' &&
    adoStatus !== 'idle' &&
    openAIStatus !== 'idle' &&
    reviewFieldsStatus !== 'idle'

  const hasErrors =
    dbState === 'error' || adoState === 'error' || openAIState === 'error' || reviewFieldsState === 'error'
  const allPassed =
    dbState === 'success' &&
    adoState === 'success' &&
    reviewFieldsState === 'success' &&
    (openAIState === 'success' || openAIState === 'skipped')

  return (
    <Card className="w-full max-w-2xl border-border/40 bg-white/95 backdrop-blur dark:bg-neutral-900/90">
      <CardHeader className="pb-4">
        <CardTitle className="text-base font-semibold">
          System Status
        </CardTitle>
        <CardDescription>
          Checking service connections
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Check Rows - Card-based like WorkerCard */}
        <HealthCheckRow
          icon={Database}
          label="Database"
          description="Supabase connection"
          status={dbStatus}
          result={dbResult}
          onRetry={executeDbCheck}
        />

        <HealthCheckRow
          icon={Cloud}
          label="Azure DevOps"
          description="Service connection"
          status={adoStatus}
          result={adoResult}
          onRetry={executeAdoCheck}
        />

        <HealthCheckRow
          icon={Bot}
          label="Azure OpenAI"
          description="Service connection"
          status={openAIStatus}
          result={openAIResult}
          onRetry={executeOpenAICheck}
        />

        <HealthCheckRow
          icon={FileText}
          label="Review Fields"
          description="Field configuration"
          status={reviewFieldsStatus}
          result={reviewFieldsResult}
          onRetry={executeReviewFieldsCheck}
        />
      </CardContent>

      {/* Footer - only show Continue when all pass */}
      {allPassed && (
        <CardFooter className="border-t pt-4">
          <Inline justify="end" className="w-full">
            <Button onClick={onRetry}>Continue</Button>
          </Inline>
        </CardFooter>
      )}
    </Card>
  )
}
