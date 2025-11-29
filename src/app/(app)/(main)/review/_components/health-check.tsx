'use client'

import { useEffect, useRef } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { Database, Cloud, Bot, FileText, FolderOpen } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/card'
import { Button } from '@/components/button'
import { cn } from '@/lib/utils'
import {
  checkDatabase,
  checkAdoConnection,
  checkOpenAIConnection,
  checkReviewFieldsConfig,
  checkPendingData,
} from '../health-actions'

type CheckState = 'idle' | 'checking' | 'success' | 'error' | 'warning' | 'skipped'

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
  warning: {
    dotColor: 'bg-amber-500',
    textColor: 'text-amber-600',
    bgColor: 'bg-amber-50/50 dark:bg-amber-950/20',
    label: 'Unavailable',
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
  /** Optional services show warning instead of error - they don't block the user */
  isOptional?: boolean
}

function HealthCheckRow({
  icon: Icon,
  label,
  description,
  status,
  result,
  onRetry,
  isOptional = false,
}: HealthCheckRowProps) {
  const rawCheckState = getCheckState(status, result)
  // Optional services show warning instead of error (they don't block reviewing)
  const checkState = isOptional && rawCheckState === 'error' ? 'warning' : rawCheckState
  const config = checkStatusConfig[checkState]
  const isChecking = status === 'executing'
  const errorMessage = result?.serverError || result?.data?.message

  // Track if there was a previous error (result persists between executions)
  const hadPreviousError = result?.data?.success === false || Boolean(result?.serverError)

  // Show retry button ONLY if:
  // 1. Currently in error or warning state (show "Retry")
  // 2. Currently retrying after an error (show "Retrying...")
  // NOT during initial check when result is undefined
  const showRetryButton = checkState === 'error' || checkState === 'warning' || (isChecking && hadPreviousError)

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

      {/* Error/Warning detail row (like WorkerCard settings row) */}
      {(checkState === 'error' || checkState === 'warning') && errorMessage && (
        <div
          className="border-t px-4 pb-3 pt-2"
          role="alert"
          aria-live={checkState === 'error' ? 'assertive' : 'polite'}
        >
          <p className={cn(
            'text-xs',
            checkState === 'error'
              ? 'text-red-600 dark:text-red-400'
              : 'text-amber-600 dark:text-amber-400'
          )}>
            {errorMessage}
          </p>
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

  const {
    execute: executeDataCheck,
    status: dataCheckStatus,
    result: dataCheckResult,
  } = useAction(checkPendingData)

  // Track if initial checks have run (prevents re-running when execute functions change)
  const hasRunInitialChecks = useRef(false)

  // Run required checks on mount
  useEffect(() => {
    if (hasRunInitialChecks.current) return
    hasRunInitialChecks.current = true
    executeDbCheck()
    executeAdoCheck()
    executeReviewFieldsCheck()
  }, [executeDbCheck, executeAdoCheck, executeReviewFieldsCheck])

  const dbState = getCheckState(dbStatus, dbResult)
  const adoState = getCheckState(adoStatus, adoResult)
  const reviewFieldsState = getCheckState(reviewFieldsStatus, reviewFieldsResult)

  // Check if required services have completed
  const requiredChecksComplete =
    dbStatus !== 'executing' && dbStatus !== 'idle' &&
    adoStatus !== 'executing' && adoStatus !== 'idle' &&
    reviewFieldsStatus !== 'executing' && reviewFieldsStatus !== 'idle'

  // Check if any required service has an error
  const hasRequiredError =
    dbState === 'error' || adoState === 'error' || reviewFieldsState === 'error'

  const allRequiredPassed =
    dbState === 'success' &&
    adoState === 'success' &&
    reviewFieldsState === 'success'

  // Run data check when required services pass
  const hasRunDataCheck = useRef(false)
  useEffect(() => {
    if (!requiredChecksComplete || !allRequiredPassed || hasRunDataCheck.current) return
    hasRunDataCheck.current = true
    executeDataCheck()
  }, [requiredChecksComplete, allRequiredPassed, executeDataCheck])

  // Only check optional services if required services have problems
  const hasRunOptionalChecks = useRef(false)
  useEffect(() => {
    if (!requiredChecksComplete || !hasRequiredError || hasRunOptionalChecks.current) return
    hasRunOptionalChecks.current = true
    executeOpenAICheck()
  }, [requiredChecksComplete, hasRequiredError, executeOpenAICheck])

  // Build data check result for display
  const dataCheckMessage = dataCheckResult?.data?.message ?? ''
  const pendingCount = dataCheckResult?.data?.pendingCount ?? 0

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
        {/* Required services - these block the user if not connected */}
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
          icon={FileText}
          label="Review Fields"
          description="Field configuration"
          status={reviewFieldsStatus}
          result={reviewFieldsResult}
          onRetry={executeReviewFieldsCheck}
        />

        {/* Optional services - only checked if required services have problems */}
        <HealthCheckRow
          icon={Bot}
          label="Azure OpenAI"
          description="Service connection"
          status={openAIStatus}
          result={openAIResult}
          onRetry={executeOpenAICheck}
          isOptional
        />

        {/* Data check - shows pending items count, allows refresh */}
        <HealthCheckRow
          icon={FolderOpen}
          label="Pending Items"
          description={pendingCount > 0 ? `${pendingCount} item${pendingCount > 1 ? 's' : ''} in queue` : 'Items awaiting review'}
          status={dataCheckStatus}
          result={{
            data: {
              success: dataCheckResult?.data?.hasPendingItems === false,
              message: dataCheckMessage,
            },
          }}
          onRetry={onRetry}
        />
      </CardContent>
    </Card>
  )
}
