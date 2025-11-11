'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ActivityIcon,
  CheckCircle2Icon,
  PlayIcon,
  RefreshCwIcon,
  XCircleIcon,
} from 'lucide-react'
import type { AgentType } from '@prisma/client'

import { Button } from '@/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/card'
import { Badge } from '@/components/badge'
import { Switch } from '@/components/switch'

import {
  toggleAgentEnabled,
  triggerAgentRun,
  retryFailedJobs,
} from '../actions'

interface AgentStats {
  type: AgentType
  enabled: boolean
  totalAgents: number
  activeAgents: number
  processingAgents: number
  offlineAgents: number
  totalJobsProcessed: number
  totalJobsSucceeded: number
  totalJobsFailed: number
  avgProcessingMs: number | null
  lastHeartbeatAt: Date | null
  queue: {
    PENDING: number
    RUNNING: number
    COMPLETED: number
    FAILED: number
  }
}

interface AgentsTabProps {
  stats: AgentStats[]
}

const formatAgentType = (type: AgentType): string => {
  switch (type) {
    case 'CLARITY_SUGGESTION':
      return 'AI Writing Assistant'
    case 'ADO_SYNC':
      return 'Work Item Importer'
    case 'CONSENSUS_EVALUATION':
      return 'Approval Tracker'
    default:
      return type
  }
}

const getAgentDescription = (type: AgentType): string => {
  switch (type) {
    case 'CLARITY_SUGGESTION':
      return 'Analyzes work items with low clarity scores and generates AI-powered improvements for titles, descriptions, and acceptance criteria.'
    case 'ADO_SYNC':
      return 'Synchronizes work items from your Azure DevOps project to the local database, keeping your review queue up-to-date.'
    case 'CONSENSUS_EVALUATION':
      return 'Monitors voting activity on AI suggestions, tracks consensus thresholds, and awards points to reviewers for approved suggestions.'
    default:
      return 'No description available'
  }
}

const formatDateTime = (date: Date | null): string => {
  if (!date) return 'Never'
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date))
}

const formatDuration = (ms: number | null): string => {
  if (ms === null || Number.isNaN(ms)) return '—'
  if (ms < 1000) return `${Math.round(ms)}ms`
  const seconds = Math.round(ms / 1000)
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes}m ${remainingSeconds}s`
}

export default function AgentsTab({ stats }: AgentsTabProps) {
  const router = useRouter()
  const [pendingAgent, setPendingAgent] = useState<AgentType | null>(null)
  const [isPending, startTransition] = useTransition()
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [localStats, setLocalStats] = useState(stats)

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      router.refresh()
    }, 30000)

    return () => clearInterval(interval)
  }, [router])

  const handleToggleEnabled = (type: AgentType, currentEnabled: boolean) => {
    setPendingAgent(type)
    setSuccessMessage(null)
    setErrorMessage(null)

    startTransition(async () => {
      try {
        const result = await toggleAgentEnabled({ type, enabled: !currentEnabled })

        if (!result.data?.success) {
          setErrorMessage(result.serverError || 'Failed to toggle agent')
          return
        }

        setSuccessMessage(result.data.message)

        // Update local state
        setLocalStats((prev) =>
          prev.map((stat) =>
            stat.type === type ? { ...stat, enabled: !currentEnabled } : stat,
          ),
        )

        setTimeout(() => setSuccessMessage(null), 3000)
      } catch (error) {
        setErrorMessage('An unexpected error occurred')
      } finally {
        setPendingAgent(null)
      }
    })
  }

  const handleTriggerRun = (type: AgentType) => {
    setPendingAgent(type)
    setSuccessMessage(null)
    setErrorMessage(null)

    startTransition(async () => {
      try {
        const result = await triggerAgentRun({ type })

        if (!result.data?.success) {
          setErrorMessage(result.serverError || 'Failed to trigger run')
          return
        }

        setSuccessMessage(`Job enqueued for ${formatAgentType(type)}`)
        setTimeout(() => {
          window.location.reload()
        }, 1500)
      } catch (error) {
        setErrorMessage('An unexpected error occurred')
      } finally {
        setPendingAgent(null)
      }
    })
  }

  const handleRetryFailed = (type: AgentType) => {
    setPendingAgent(type)
    setSuccessMessage(null)
    setErrorMessage(null)

    startTransition(async () => {
      try {
        const result = await retryFailedJobs({ type })

        if (!result.data?.success) {
          setErrorMessage(result.serverError || 'Failed to retry jobs')
          return
        }

        setSuccessMessage(result.data.message)
        setTimeout(() => {
          window.location.reload()
        }, 1500)
      } catch (error) {
        setErrorMessage('An unexpected error occurred')
      } finally {
        setPendingAgent(null)
      }
    })
  }

  if (localStats.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No agents configured</CardTitle>
          <CardDescription>
            No background worker agents are currently registered.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  // Calculate overall KPI stats
  const totalJobsProcessed = localStats.reduce((sum, stat) => sum + stat.totalJobsProcessed, 0)
  const totalJobsSucceeded = localStats.reduce((sum, stat) => sum + stat.totalJobsSucceeded, 0)
  const successRate = totalJobsProcessed > 0
    ? Math.round((totalJobsSucceeded / totalJobsProcessed) * 100)
    : 0
  const queueDepth = localStats.reduce((sum, stat) => sum + stat.queue.PENDING, 0)
  const totalProcessingTime = localStats.reduce((sum, stat) => {
    if (!stat.avgProcessingMs) return sum
    return sum + (stat.avgProcessingMs * stat.totalJobsProcessed)
  }, 0)
  const avgDuration = totalJobsProcessed > 0 ? totalProcessingTime / totalJobsProcessed : null

  return (
    <div className="space-y-6">
      {successMessage && (
        <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          {successMessage}
        </div>
      )}

      {errorMessage && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {errorMessage}
        </div>
      )}

      {/* Overall KPI Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Total Processed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums">{totalJobsProcessed.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Success Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold tabular-nums ${
              successRate >= 95 ? 'text-green-600' :
              successRate >= 80 ? 'text-yellow-600' :
              'text-red-600'
            }`}>
              {successRate}%
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Queue Depth
            </CardTitle>
            <CardDescription className="text-xs">Jobs waiting to be processed</CardDescription>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold tabular-nums ${
              queueDepth > 0 ? 'text-neutral-900' : 'text-neutral-400'
            }`}>
              {queueDepth.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Avg Duration
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tabular-nums">{formatDuration(avgDuration)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Per-Agent Cards */}
      {localStats.map((stat) => {
        const isPendingForAgent = pendingAgent === stat.type
        const hasFailedJobs = stat.queue.FAILED > 0

        return (
          <Card key={stat.type}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <CardTitle>{formatAgentType(stat.type)}</CardTitle>
                    <Badge variant={stat.enabled ? 'default' : 'secondary'}>
                      {stat.enabled ? 'Enabled' : 'Disabled'}
                    </Badge>
                  </div>
                  <p className="text-sm text-neutral-600">
                    {getAgentDescription(stat.type)}
                  </p>
                  <CardDescription className="text-xs">
                    {stat.activeAgents} active | {stat.totalAgents} total workers
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-neutral-600">
                    {stat.enabled ? 'Enabled' : 'Disabled'}
                  </span>
                  <Switch
                    checked={stat.enabled}
                    onCheckedChange={() => handleToggleEnabled(stat.type, stat.enabled)}
                    disabled={isPendingForAgent}
                    aria-label={`Toggle ${formatAgentType(stat.type)} agent`}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Worker Stats */}
              <div className="grid gap-4 rounded-lg border border-neutral-200 bg-neutral-50 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-sm text-neutral-500">Active Workers</p>
                  <p className="mt-1 text-2xl font-semibold text-neutral-900">
                    {stat.activeAgents}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {stat.processingAgents} processing
                  </p>
                </div>
                <div>
                  <p className="text-sm text-neutral-500">Jobs Processed</p>
                  <p className="mt-1 text-2xl font-semibold text-neutral-900">
                    {stat.totalJobsProcessed.toLocaleString()}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {stat.totalJobsSucceeded.toLocaleString()} succeeded •{' '}
                    {stat.totalJobsFailed.toLocaleString()} failed
                  </p>
                </div>
                <div>
                  <p className="text-sm text-neutral-500">Avg Processing Time</p>
                  <p className="mt-1 text-2xl font-semibold text-neutral-900">
                    {formatDuration(stat.avgProcessingMs)}
                  </p>
                  <p className="text-xs text-neutral-500">
                    Last: {formatDateTime(stat.lastHeartbeatAt)}
                  </p>
                </div>
              </div>

              {/* Queue Stats */}
              <div>
                <p className="mb-2 text-sm font-medium text-neutral-700">
                  Job Queue
                </p>
                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="rounded-md border border-neutral-200 bg-white p-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                      Pending
                    </p>
                    <p className="mt-1 text-lg font-semibold text-blue-600">
                      {stat.queue.PENDING}
                    </p>
                  </div>
                  <div className="rounded-md border border-neutral-200 bg-white p-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                      Running
                    </p>
                    <p className="mt-1 text-lg font-semibold text-yellow-600">
                      {stat.queue.RUNNING}
                    </p>
                  </div>
                  <div className="rounded-md border border-neutral-200 bg-white p-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                      Completed
                    </p>
                    <p className="mt-1 text-lg font-semibold text-green-600">
                      {stat.queue.COMPLETED}
                    </p>
                  </div>
                  <div className="rounded-md border border-neutral-200 bg-white p-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                      Failed
                    </p>
                    <p className="mt-1 text-lg font-semibold text-red-600">
                      {stat.queue.FAILED}
                    </p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2 border-t border-neutral-200 pt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleTriggerRun(stat.type)}
                  disabled={isPendingForAgent || !stat.enabled}
                  className="gap-2"
                >
                  <PlayIcon className="h-4 w-4" />
                  Run Now
                </Button>

                {hasFailedJobs && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleRetryFailed(stat.type)}
                    disabled={isPendingForAgent}
                    className="gap-2"
                  >
                    <RefreshCwIcon className="h-4 w-4" />
                    Retry Failed ({stat.queue.FAILED})
                  </Button>
                )}

                <Link
                  href={`/settings/agents/${stat.type}`}
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-neutral-200 bg-white px-3 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
                >
                  <ActivityIcon className="h-4 w-4" />
                  View Details
                </Link>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
