'use client'

import { useEffect, useRef, useState } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { Database, Cloud, Bot, FileText, FolderOpen, FolderTree } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import {
  Card,
  CardContent,
} from '@/components/card'
import { Button } from '@/components/button'
import { cn } from '@shared/utils'
import { useCachedAction } from '@/hooks/use-cached-action'
import {
  checkDatabase,
  checkAdoConnection,
  checkOpenAIConnection,
  checkScopeConfig,
  checkReviewFieldsConfig,
  checkPendingData,
  type HealthCheckResult,
  type DataCheckResult,
} from '../health-actions'

type CheckState = 'idle' | 'checking' | 'success' | 'error' | 'warning' | 'skipped' | 'info'
type CheckCategory = 'service' | 'config' | 'data'

// Status dot colors only - no backgrounds
const statusStyles: Record<CheckState, { dotColor: string; textColor: string }> = {
  idle: { dotColor: 'bg-neutral-300', textColor: 'text-neutral-500' },
  checking: { dotColor: 'bg-blue-500 animate-pulse', textColor: 'text-blue-600' },
  success: { dotColor: 'bg-green-500', textColor: 'text-green-600' },
  error: { dotColor: 'bg-red-500', textColor: 'text-red-600' },
  warning: { dotColor: 'bg-amber-500', textColor: 'text-amber-600' },
  skipped: { dotColor: 'bg-neutral-300', textColor: 'text-neutral-500' },
  info: { dotColor: 'bg-blue-500', textColor: 'text-blue-600' },
}

// Labels differ by category
const statusLabels: Record<CheckCategory, Record<CheckState, string>> = {
  service: {
    idle: '',
    checking: 'Checking...',
    success: 'Connected',
    error: 'Failed',
    warning: 'Unavailable',
    skipped: 'Skipped',
    info: '',
  },
  config: {
    idle: '',
    checking: 'Checking...',
    success: 'Configured',
    error: 'Needs setup',  // Yellow warning, not red error
    warning: 'Needs setup',
    skipped: 'Skipped',
    info: '',
  },
  data: {
    idle: '',
    checking: 'Checking...',
    success: '',
    error: '',
    warning: '',
    skipped: '',
    info: '',
  },
}

function getStatusConfig(state: CheckState, category: CheckCategory) {
  return {
    ...statusStyles[state],
    label: statusLabels[category][state],
  }
}

// Helper to determine check state from action status + result
function getCheckState(
  status: string,
  result?: { data?: { success?: boolean; skipped?: boolean; info?: boolean } }
): CheckState {
  if (status === 'executing') return 'checking'
  if (status === 'idle') return 'idle'
  if (result?.data?.skipped) return 'skipped'
  if (result?.data?.info) return 'info'
  if (result?.data?.success) return 'success'
  if (status === 'hasSucceeded' && result?.data?.success === false) return 'error'
  if (status === 'hasErrored') return 'error'
  return 'idle'
}

// Individual check row
interface HealthCheckRowProps {
  icon: LucideIcon
  label: string
  description: string
  status: string
  result?: {
    data?: { success?: boolean; skipped?: boolean; info?: boolean; message?: string }
    serverError?: string
  }
  onRetry: () => void
  category?: CheckCategory
  /** Config checks show warning instead of error - they're guidance, not failures */
  isConfig?: boolean
}

function HealthCheckRow({
  icon: Icon,
  label,
  description,
  status,
  result,
  onRetry,
  category = 'service',
  isConfig = false,
}: HealthCheckRowProps) {
  const rawCheckState = getCheckState(status, result)
  // Config checks: show warning (yellow) instead of error (red)
  const checkState = isConfig && rawCheckState === 'error' ? 'warning' : rawCheckState
  const config = getStatusConfig(checkState, category)
  const isChecking = status === 'executing'
  const errorMessage = result?.serverError || result?.data?.message

  const hadPreviousError = result?.data?.success === false || Boolean(result?.serverError)
  // Only show retry for service errors, not config warnings
  const showRetryButton = !isConfig && (checkState === 'error' || (isChecking && hadPreviousError))

  return (
    <div className="rounded-lg border">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            className={cn('h-2 w-2 shrink-0 rounded-full', config.dotColor)}
            aria-label={config.label ? `Status: ${config.label}` : undefined}
          />
          <Icon className="h-5 w-5 shrink-0 text-neutral-500" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <span className="text-sm font-medium">{label}</span>
            <div className="text-xs text-neutral-500">{description}</div>
          </div>
        </div>

        <div className="ml-4 flex shrink-0 items-center gap-3">
          {config.label && (
            <span className={cn('text-xs font-medium', config.textColor)}>
              {config.label}
            </span>
          )}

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

      {/* Show message for warnings (config issues) */}
      {checkState === 'warning' && errorMessage && (
        <div className="border-t px-4 pb-3 pt-2">
          <p className="text-xs text-amber-600 dark:text-amber-400">
            {errorMessage}
          </p>
        </div>
      )}

      {/* Show message for errors (service failures) */}
      {checkState === 'error' && errorMessage && (
        <div className="border-t px-4 pb-3 pt-2" role="alert" aria-live="assertive">
          <p className="text-xs text-red-600 dark:text-red-400">
            {errorMessage}
          </p>
        </div>
      )}
    </div>
  )
}

// Helper to check if a state allows continuing to next check
function canContinue(state: CheckState): boolean {
  return state === 'success' || state === 'info'
}

// ----- Application Health Component -----

interface ApplicationHealthProps {
  workspaceId: string
  workspaceName?: string
}

/**
 * Application health checks: Pending Items, Scope, Review Fields
 * Runs sequentially, stops at first non-green result.
 * Includes nested "Check service status" trigger for ServiceHealth
 */
export function ApplicationHealth({ workspaceId, workspaceName }: ApplicationHealthProps) {
  const [showServices, setShowServices] = useState(false)

  const {
    execute: executeDataCheck,
    forceExecute: forceDataCheck,
    status: dataCheckStatus,
    result: dataCheckResult,
  } = useCachedAction<DataCheckResult>(checkPendingData, {
    cacheKey: `${workspaceId}:pendingData`,
  })

  const {
    execute: executeScopeCheck,
    forceExecute: forceScopeCheck,
    status: scopeStatus,
    result: scopeResult,
  } = useCachedAction<HealthCheckResult>(checkScopeConfig, {
    cacheKey: `${workspaceId}:scope`,
  })

  const {
    execute: executeReviewFieldsCheck,
    forceExecute: forceReviewFieldsCheck,
    status: reviewFieldsStatus,
    result: reviewFieldsResult,
  } = useCachedAction<HealthCheckResult>(checkReviewFieldsConfig, {
    cacheKey: `${workspaceId}:reviewFields`,
  })

  // Compute states for each check
  const dataState = getCheckState(dataCheckStatus, {
    data: { success: true, info: dataCheckResult?.data?.hasPendingItems },
  })
  // For scope, get raw state (before isConfig transforms error→warning)
  const scopeRawState = getCheckState(scopeStatus, scopeResult)
  const reviewFieldsRawState = getCheckState(reviewFieldsStatus, reviewFieldsResult)

  // Determine eligibility: can only show/run if previous check passed
  const dataCompleted = dataCheckStatus === 'hasSucceeded'
  const scopeEligible = dataCompleted && canContinue(dataState)
  const reviewFieldsEligible = scopeEligible && scopeStatus === 'hasSucceeded' && canContinue(scopeRawState)

  // Sequential execution: start with first check
  const hasStarted = useRef(false)
  useEffect(() => {
    if (hasStarted.current) return
    hasStarted.current = true
    executeDataCheck()
  }, [executeDataCheck])

  // Chain: after data check completes successfully, run scope check
  useEffect(() => {
    if (scopeEligible && scopeStatus === 'idle') {
      executeScopeCheck()
    }
  }, [scopeEligible, scopeStatus, executeScopeCheck])

  // Chain: after scope check completes successfully, run review fields check
  useEffect(() => {
    if (reviewFieldsEligible && reviewFieldsStatus === 'idle') {
      executeReviewFieldsCheck()
    }
  }, [reviewFieldsEligible, reviewFieldsStatus, executeReviewFieldsCheck])

  const pendingCount = dataCheckResult?.data?.pendingCount ?? 0

  return (
    <div className="space-y-4">
      {/* Application health section */}
      <div className="space-y-3">
        <h3 className="text-xs font-medium uppercase tracking-wide text-neutral-500">
          {workspaceName ? `${workspaceName} | Application health` : 'Application health'}
        </h3>

        <HealthCheckRow
          icon={FolderOpen}
          label="Pending Items"
          description={pendingCount > 0 ? `${pendingCount.toLocaleString()} item${pendingCount > 1 ? 's' : ''} in queue` : 'No items in queue'}
          status={dataCheckStatus}
          result={{
            data: {
              success: dataCheckStatus === 'hasSucceeded',
              info: dataCheckResult?.data?.hasPendingItems === true,
            },
          }}
          onRetry={forceDataCheck}
          category="data"
        />

        <HealthCheckRow
          icon={FolderTree}
          label="Scope"
          description="Area path configuration"
          status={scopeEligible ? scopeStatus : 'idle'}
          result={scopeEligible ? scopeResult : undefined}
          onRetry={forceScopeCheck}
          category="config"
          isConfig
        />

        <HealthCheckRow
          icon={FileText}
          label="Review Fields"
          description="Field configuration"
          status={reviewFieldsEligible ? reviewFieldsStatus : 'idle'}
          result={reviewFieldsEligible ? reviewFieldsResult : undefined}
          onRetry={forceReviewFieldsCheck}
          category="config"
          isConfig
        />
      </div>

      {/* Divider + Service status trigger */}
      <div className="border-t pt-4">
        {!showServices ? (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowServices(true)}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Check service status"
              aria-expanded={showServices}
            >
              Check service status
            </button>
          </div>
        ) : (
          <ServiceHealth workspaceId={workspaceId} />
        )}
      </div>
    </div>
  )
}

// ----- Service Health Component -----

interface ServiceHealthProps {
  workspaceId: string
}

/**
 * Service health checks: Database, Azure DevOps, Azure OpenAI
 * Runs sequentially, stops at first non-green result.
 */
export function ServiceHealth({ workspaceId }: ServiceHealthProps) {
  const {
    execute: executeDbCheck,
    forceExecute: forceDbCheck,
    status: dbStatus,
    result: dbResult,
  } = useCachedAction<HealthCheckResult>(checkDatabase, {
    cacheKey: `${workspaceId}:database`,
  })

  const {
    execute: executeAdoCheck,
    forceExecute: forceAdoCheck,
    status: adoStatus,
    result: adoResult,
  } = useCachedAction<HealthCheckResult>(checkAdoConnection, {
    cacheKey: `${workspaceId}:ado`,
  })

  const {
    execute: executeOpenAICheck,
    forceExecute: forceOpenAICheck,
    status: openAIStatus,
    result: openAIResult,
  } = useCachedAction<HealthCheckResult & { skipped?: boolean }>(checkOpenAIConnection, {
    cacheKey: `${workspaceId}:openai`,
  })

  // Compute states for each check
  const dbState = getCheckState(dbStatus, dbResult)
  const adoState = getCheckState(adoStatus, adoResult)

  // Determine eligibility: can only show/run if previous check passed
  const dbCompleted = dbStatus === 'hasSucceeded'
  const adoEligible = dbCompleted && canContinue(dbState)
  const openAIEligible = adoEligible && adoStatus === 'hasSucceeded' && canContinue(adoState)

  // Sequential execution: start with database check
  const hasStarted = useRef(false)
  useEffect(() => {
    if (hasStarted.current) return
    hasStarted.current = true
    executeDbCheck()
  }, [executeDbCheck])

  // Chain: after DB check succeeds, run ADO check
  useEffect(() => {
    if (adoEligible && adoStatus === 'idle') {
      executeAdoCheck()
    }
  }, [adoEligible, adoStatus, executeAdoCheck])

  // Chain: after ADO check succeeds, run OpenAI check
  useEffect(() => {
    if (openAIEligible && openAIStatus === 'idle') {
      executeOpenAICheck()
    }
  }, [openAIEligible, openAIStatus, executeOpenAICheck])

  return (
    <div className="space-y-3">
      <h3 className="text-xs font-medium uppercase tracking-wide text-neutral-500">
        Service health
      </h3>

      <HealthCheckRow
        icon={Database}
        label="Database"
        description="Supabase connection"
        status={dbStatus}
        result={dbResult}
        onRetry={forceDbCheck}
        category="service"
      />

      <HealthCheckRow
        icon={Cloud}
        label="Azure DevOps"
        description="Service connection"
        status={adoEligible ? adoStatus : 'idle'}
        result={adoEligible ? adoResult : undefined}
        onRetry={forceAdoCheck}
        category="service"
      />

      <HealthCheckRow
        icon={Bot}
        label="Azure OpenAI"
        description="Service connection"
        status={openAIEligible ? openAIStatus : 'idle'}
        result={openAIEligible ? openAIResult : undefined}
        onRetry={forceOpenAICheck}
        category="service"
        isConfig  // Optional service - shows warning not error
      />
    </div>
  )
}

// ----- Full Health Check (for standalone status page) -----

interface FullHealthCheckProps {
  workspaceId: string
  workspaceName?: string
}

/**
 * Combined health check showing both Application and Service health.
 * Used on the standalone /status page.
 */
export function FullHealthCheck({ workspaceId, workspaceName }: FullHealthCheckProps) {
  return (
    <Card className="w-full max-w-2xl border-border/40 bg-white/95 backdrop-blur dark:bg-neutral-900/90">
      <CardContent className="space-y-5 pt-6">
        {/* Application health */}
        <ApplicationHealthSection workspaceId={workspaceId} workspaceName={workspaceName} />

        {/* Divider */}
        <div className="border-t" />

        {/* Service health */}
        <ServiceHealth workspaceId={workspaceId} />
      </CardContent>
    </Card>
  )
}

/**
 * Application health section without the service trigger.
 * Used in FullHealthCheck where services are always shown.
 */
function ApplicationHealthSection({ workspaceId, workspaceName }: { workspaceId: string; workspaceName?: string }) {
  const {
    execute: executeDataCheck,
    forceExecute: forceDataCheck,
    status: dataCheckStatus,
    result: dataCheckResult,
  } = useCachedAction<DataCheckResult>(checkPendingData, {
    cacheKey: `${workspaceId}:pendingData`,
  })

  const {
    execute: executeScopeCheck,
    forceExecute: forceScopeCheck,
    status: scopeStatus,
    result: scopeResult,
  } = useCachedAction<HealthCheckResult>(checkScopeConfig, {
    cacheKey: `${workspaceId}:scope`,
  })

  const {
    execute: executeReviewFieldsCheck,
    forceExecute: forceReviewFieldsCheck,
    status: reviewFieldsStatus,
    result: reviewFieldsResult,
  } = useCachedAction<HealthCheckResult>(checkReviewFieldsConfig, {
    cacheKey: `${workspaceId}:reviewFields`,
  })

  // Compute states for each check
  const dataState = getCheckState(dataCheckStatus, {
    data: { success: true, info: dataCheckResult?.data?.hasPendingItems },
  })
  const scopeRawState = getCheckState(scopeStatus, scopeResult)

  // Determine eligibility: can only show/run if previous check passed
  const dataCompleted = dataCheckStatus === 'hasSucceeded'
  const scopeEligible = dataCompleted && canContinue(dataState)
  const reviewFieldsEligible = scopeEligible && scopeStatus === 'hasSucceeded' && canContinue(scopeRawState)

  // Sequential execution
  const hasStarted = useRef(false)
  useEffect(() => {
    if (hasStarted.current) return
    hasStarted.current = true
    executeDataCheck()
  }, [executeDataCheck])

  useEffect(() => {
    if (scopeEligible && scopeStatus === 'idle') {
      executeScopeCheck()
    }
  }, [scopeEligible, scopeStatus, executeScopeCheck])

  useEffect(() => {
    if (reviewFieldsEligible && reviewFieldsStatus === 'idle') {
      executeReviewFieldsCheck()
    }
  }, [reviewFieldsEligible, reviewFieldsStatus, executeReviewFieldsCheck])

  const pendingCount = dataCheckResult?.data?.pendingCount ?? 0

  return (
    <div className="space-y-3">
      <h3 className="text-xs font-medium uppercase tracking-wide text-neutral-500">
        {workspaceName ? `${workspaceName} | Application health` : 'Application health'}
      </h3>

      <HealthCheckRow
        icon={FolderOpen}
        label="Pending Items"
        description={pendingCount > 0 ? `${pendingCount.toLocaleString()} item${pendingCount > 1 ? 's' : ''} in queue` : 'No items in queue'}
        status={dataCheckStatus}
        result={{
          data: {
            success: dataCheckStatus === 'hasSucceeded',
            info: dataCheckResult?.data?.hasPendingItems === true,
          },
        }}
        onRetry={forceDataCheck}
        category="data"
      />

      <HealthCheckRow
        icon={FolderTree}
        label="Scope"
        description="Area path configuration"
        status={scopeEligible ? scopeStatus : 'idle'}
        result={scopeEligible ? scopeResult : undefined}
        onRetry={forceScopeCheck}
        category="config"
        isConfig
      />

      <HealthCheckRow
        icon={FileText}
        label="Review Fields"
        description="Field configuration"
        status={reviewFieldsEligible ? reviewFieldsStatus : 'idle'}
        result={reviewFieldsEligible ? reviewFieldsResult : undefined}
        onRetry={forceReviewFieldsCheck}
        category="config"
        isConfig
      />
    </div>
  )
}

// ----- Legacy HealthCheck (for error boundary) -----

interface HealthCheckProps {
  onRetry: () => void
}

/**
 * Legacy health check component for error boundaries.
 * Uses useAction directly without caching since error boundaries
 * don't have access to workspaceId.
 * Runs sequentially, stops at first non-green.
 */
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
    execute: executeScopeCheck,
    status: scopeStatus,
    result: scopeResult,
  } = useAction(checkScopeConfig)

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

  // Compute states for each check
  const dataState = getCheckState(dataCheckStatus, {
    data: { success: true, info: dataCheckResult?.data?.hasPendingItems },
  })
  const scopeRawState = getCheckState(scopeStatus, scopeResult)
  const reviewFieldsRawState = getCheckState(reviewFieldsStatus, reviewFieldsResult)
  const dbState = getCheckState(dbStatus, dbResult)
  const adoState = getCheckState(adoStatus, adoResult)

  // Determine eligibility for app checks
  const dataCompleted = dataCheckStatus === 'hasSucceeded'
  const scopeEligible = dataCompleted && canContinue(dataState)
  const reviewFieldsEligible = scopeEligible && scopeStatus === 'hasSucceeded' && canContinue(scopeRawState)

  // Service checks only start after all app checks pass
  const dbEligible = reviewFieldsEligible && reviewFieldsStatus === 'hasSucceeded' && canContinue(reviewFieldsRawState)
  const adoEligible = dbEligible && dbStatus === 'hasSucceeded' && canContinue(dbState)
  const openAIEligible = adoEligible && adoStatus === 'hasSucceeded' && canContinue(adoState)

  // Sequential: start with data check
  const hasStarted = useRef(false)
  useEffect(() => {
    if (hasStarted.current) return
    hasStarted.current = true
    executeDataCheck()
  }, [executeDataCheck])

  // Chain application checks
  useEffect(() => {
    if (scopeEligible && scopeStatus === 'idle') {
      executeScopeCheck()
    }
  }, [scopeEligible, scopeStatus, executeScopeCheck])

  useEffect(() => {
    if (reviewFieldsEligible && reviewFieldsStatus === 'idle') {
      executeReviewFieldsCheck()
    }
  }, [reviewFieldsEligible, reviewFieldsStatus, executeReviewFieldsCheck])

  // Chain service checks
  useEffect(() => {
    if (dbEligible && dbStatus === 'idle') {
      executeDbCheck()
    }
  }, [dbEligible, dbStatus, executeDbCheck])

  useEffect(() => {
    if (adoEligible && adoStatus === 'idle') {
      executeAdoCheck()
    }
  }, [adoEligible, adoStatus, executeAdoCheck])

  useEffect(() => {
    if (openAIEligible && openAIStatus === 'idle') {
      executeOpenAICheck()
    }
  }, [openAIEligible, openAIStatus, executeOpenAICheck])

  const pendingCount = dataCheckResult?.data?.pendingCount ?? 0

  return (
    <Card className="w-full max-w-2xl border-border/40 bg-white/95 backdrop-blur dark:bg-neutral-900/90">
      <CardContent className="space-y-5 pt-6">
        {/* Application section */}
        <div className="space-y-3">
          <h3 className="text-xs font-medium uppercase tracking-wide text-neutral-500">
            Application health
          </h3>

          <HealthCheckRow
            icon={FolderOpen}
            label="Pending Items"
            description={pendingCount > 0 ? `${pendingCount.toLocaleString()} item${pendingCount > 1 ? 's' : ''} in queue` : 'No items in queue'}
            status={dataCheckStatus}
            result={{
              data: {
                success: dataCheckStatus === 'hasSucceeded',
                info: dataCheckResult?.data?.hasPendingItems === true,
              },
            }}
            onRetry={onRetry}
            category="data"
          />

          <HealthCheckRow
            icon={FolderTree}
            label="Scope"
            description="Area path configuration"
            status={scopeEligible ? scopeStatus : 'idle'}
            result={scopeEligible ? scopeResult : undefined}
            onRetry={executeScopeCheck}
            category="config"
            isConfig
          />

          <HealthCheckRow
            icon={FileText}
            label="Review Fields"
            description="Field configuration"
            status={reviewFieldsEligible ? reviewFieldsStatus : 'idle'}
            result={reviewFieldsEligible ? reviewFieldsResult : undefined}
            onRetry={executeReviewFieldsCheck}
            category="config"
            isConfig
          />
        </div>

        {/* Divider */}
        <div className="border-t" />

        {/* Services section */}
        <div className="space-y-3">
          <h3 className="text-xs font-medium uppercase tracking-wide text-neutral-500">
            Service health
          </h3>

          <HealthCheckRow
            icon={Database}
            label="Database"
            description="Supabase connection"
            status={dbEligible ? dbStatus : 'idle'}
            result={dbEligible ? dbResult : undefined}
            onRetry={executeDbCheck}
            category="service"
          />

          <HealthCheckRow
            icon={Cloud}
            label="Azure DevOps"
            description="Service connection"
            status={adoEligible ? adoStatus : 'idle'}
            result={adoEligible ? adoResult : undefined}
            onRetry={executeAdoCheck}
            category="service"
          />

          <HealthCheckRow
            icon={Bot}
            label="Azure OpenAI"
            description="Service connection"
            status={openAIEligible ? openAIStatus : 'idle'}
            result={openAIEligible ? openAIResult : undefined}
            onRetry={executeOpenAICheck}
            category="service"
            isConfig  // Optional - shows warning not error
          />
        </div>
      </CardContent>
    </Card>
  )
}
