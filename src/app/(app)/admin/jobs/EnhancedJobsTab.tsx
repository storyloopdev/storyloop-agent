'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { CircleIcon, PlayIcon, AlertCircleIcon, ChevronRightIcon } from 'lucide-react'
import type { AgentType } from '@prisma/client'

import { Button } from '@/components/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/alert'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/accordion'
import { ScrollArea } from '@/components/scroll-area'

import { toggleAgentEnabled, manualSync } from '../actions'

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

interface SyncInfo {
  lastSyncAt: Date | null
  lastSyncItemCount: number
  status: 'RUNNING' | 'SUCCESS' | 'FAILED' | null
  scope: string
}

interface SyncRun {
  id: string
  status: 'RUNNING' | 'SUCCESS' | 'FAILED'
  scope: string
  fetched: number
  imported: number
  updated: number
  skipped: number
  error: string | null
  startedAt: string
  finishedAt: string | null
  durationMs: number | null
}

interface EnhancedJobsTabProps {
  stats: AgentStats[]
  syncInfo: SyncInfo | null
  isConfigured: boolean
  recentRuns: SyncRun[]
}

const formatAgentType = (type: AgentType): string => {
  switch (type) {
    case 'CLARITY_SUGGESTION':
      return 'Clarity Suggestions'
    case 'ADO_SYNC':
      return 'ADO Sync'
    default:
      return type
  }
}

const formatRelativeTime = (date: Date | null): string => {
  if (!date) return 'Never'

  const now = new Date()
  const past = new Date(date)
  const diffMs = now.getTime() - past.getTime()
  const diffSecs = Math.floor(diffMs / 1000)
  const diffMins = Math.floor(diffSecs / 60)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSecs < 60) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 30) return `${diffDays}d ago`

  return past.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

const formatDuration = (ms: number | null): string => {
  if (!ms) return '-'
  const seconds = ms / 1000
  if (seconds < 1) return `${ms}ms`
  if (seconds < 60) return `${seconds.toFixed(1)}s`
  const minutes = Math.floor(seconds / 60)
  const remainingSecs = Math.floor(seconds % 60)
  return `${minutes}m ${remainingSecs}s`
}

export default function EnhancedJobsTab({ stats, syncInfo, isConfigured, recentRuns }: EnhancedJobsTabProps) {
  const [pendingAgent, setPendingAgent] = useState<AgentType | null>(null)
  const [isSyncing, setIsSyncing] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [localStats, setLocalStats] = useState(stats)
  const router = useRouter()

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

    startTransition(async () => {
      try {
        await toggleAgentEnabled({ type, enabled: !currentEnabled })

        setLocalStats((prev) =>
          prev.map((stat) =>
            stat.type === type ? { ...stat, enabled: !currentEnabled } : stat,
          ),
        )
      } finally {
        setPendingAgent(null)
      }
    })
  }

  const handleSync = () => {
    setIsSyncing(true)
    setSuccessMessage(null)

    startTransition(async () => {
      try {
        const result = await manualSync()

        if (result.data?.success) {
          setSuccessMessage(
            `Sync complete. Imported ${result.data.imported}, updated ${result.data.updated}, skipped ${result.data.skipped}.`
          )

          setTimeout(() => {
            router.refresh()
          }, 1500)
        } else {
          setIsSyncing(false)
        }
      } catch (error) {
        setIsSyncing(false)
      }
    })
  }

  // Calculate KPI metrics
  const totalJobsProcessed = localStats.reduce((sum, s) => sum + s.totalJobsProcessed, 0)
  const totalJobsSucceeded = localStats.reduce((sum, s) => sum + s.totalJobsSucceeded, 0)
  const totalJobsFailed = localStats.reduce((sum, s) => sum + s.totalJobsFailed, 0)
  const successRate = totalJobsProcessed > 0
    ? Math.round((totalJobsSucceeded / totalJobsProcessed) * 100)
    : 0
  const queueDepth = localStats.reduce((sum, s) => sum + s.queue.PENDING, 0)
  const avgDuration = localStats
    .filter(s => s.avgProcessingMs !== null)
    .reduce((sum, s, _, arr) => sum + (s.avgProcessingMs || 0) / arr.length, 0)

  const failedRuns = recentRuns.filter(r => r.status === 'FAILED')

  if (localStats.length === 0) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-white py-12 text-center">
        <p className="text-sm text-neutral-500">No background jobs configured</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {successMessage && (
        <Alert className="border-green-200 bg-green-50">
          <AlertCircleIcon className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-900">{successMessage}</AlertDescription>
        </Alert>
      )}

      {/* KPI Cards */}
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

      {/* Failed Jobs Alert */}
      {failedRuns.length > 0 && (
        <Alert variant="destructive">
          <AlertCircleIcon className="h-4 w-4" />
          <AlertTitle>Failed Runs Need Attention</AlertTitle>
          <AlertDescription>
            {failedRuns.length} sync run{failedRuns.length > 1 ? 's' : ''} failed in recent history.
            Check the run history below for error details. Workers will retry automatically based on configured policy.
          </AlertDescription>
        </Alert>
      )}

      {/* Jobs Status Table */}
      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-neutral-100">
                <th className="px-6 py-4 text-left">
                  <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                    Job Type
                  </span>
                </th>
                <th className="px-6 py-4 text-left">
                  <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                    Status
                  </span>
                </th>
                <th className="px-6 py-4 text-center">
                  <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                    Workers
                  </span>
                </th>
                <th className="px-6 py-4 text-center">
                  <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                    Processed
                  </span>
                </th>
                <th className="px-6 py-4 text-center">
                  <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                    Pending
                  </span>
                </th>
                <th className="px-6 py-4 text-left">
                  <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                    Last Activity
                  </span>
                </th>
                <th className="px-6 py-4 text-right">
                  <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                    Actions
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {localStats.map((stat, index) => {
                const isPendingForAgent = pendingAgent === stat.type
                const isActive = stat.activeAgents > 0
                const isAdoSync = stat.type === 'ADO_SYNC'
                const isLast = index === localStats.length - 1

                const lastActivityTime = isAdoSync && syncInfo?.lastSyncAt
                  ? syncInfo.lastSyncAt
                  : stat.lastHeartbeatAt

                return (
                  <tr
                    key={stat.type}
                    className={`group transition-colors hover:bg-neutral-50/50 ${!isLast ? 'border-b border-neutral-100' : ''}`}
                  >
                    <td className="px-6 py-6">
                      <span className="text-sm font-medium text-neutral-900">
                        {formatAgentType(stat.type)}
                      </span>
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex items-center gap-2">
                        <CircleIcon
                          className={`h-2 w-2 ${
                            stat.enabled
                              ? 'fill-green-500 text-green-500'
                              : 'fill-neutral-300 text-neutral-300'
                          }`}
                        />
                        <span className={`text-sm font-medium ${
                          stat.enabled ? 'text-green-700' : 'text-neutral-500'
                        }`}>
                          {stat.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-6 text-center">
                      <div className="text-sm font-semibold tabular-nums text-neutral-900">
                        {stat.totalAgents}
                      </div>
                      {isActive && (
                        <div className="mt-0.5 text-xs text-neutral-500">
                          {stat.activeAgents} active
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-6 text-center">
                      <div className="text-sm font-semibold tabular-nums text-neutral-900">
                        {stat.totalJobsProcessed.toLocaleString()}
                      </div>
                    </td>
                    <td className="px-6 py-6 text-center">
                      <div className={`text-sm font-semibold tabular-nums ${
                        stat.queue.PENDING > 0 ? 'text-neutral-900' : 'text-neutral-400'
                      }`}>
                        {stat.queue.PENDING.toLocaleString()}
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <div className="text-sm text-neutral-600">
                        {formatRelativeTime(lastActivityTime)}
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex items-center justify-end gap-2">
                        {isAdoSync && isConfigured && stat.enabled && (
                          <Button
                            onClick={handleSync}
                            disabled={isSyncing || isPending}
                            size="sm"
                            variant="ghost"
                            className="h-8 gap-1.5 px-3 cursor-pointer"
                          >
                            <PlayIcon className="h-3.5 w-3.5" />
                            <span className="text-xs font-medium">
                              {isSyncing ? 'Running…' : 'Run'}
                            </span>
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleEnabled(stat.type, stat.enabled)}
                          disabled={isPendingForAgent}
                          className="h-8 w-20 px-3 cursor-pointer"
                        >
                          <span className="text-xs font-medium">
                            {stat.enabled ? 'Disable' : 'Enable'}
                          </span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Run History with Expandable Details */}
      {recentRuns.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-neutral-900">Recent Sync Runs</h2>

          <Card>
            <CardContent className="p-0">
              <Accordion type="single" collapsible className="w-full">
                {recentRuns.map((run) => (
                  <AccordionItem key={run.id} value={run.id} className="border-b last:border-0">
                    <AccordionTrigger className="px-6 py-4 hover:no-underline">
                      <div className="flex items-center justify-between w-full pr-4">
                        <div className="flex items-center gap-4">
                          <CircleIcon
                            className={`h-2 w-2 ${
                              run.status === 'SUCCESS'
                                ? 'fill-green-500 text-green-500'
                                : run.status === 'FAILED'
                                  ? 'fill-red-500 text-red-500'
                                  : 'fill-yellow-500 text-yellow-500'
                            }`}
                          />
                          <span className="text-sm font-medium">
                            {formatRelativeTime(new Date(run.startedAt))}
                          </span>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            run.status === 'SUCCESS'
                              ? 'bg-green-100 text-green-700'
                              : run.status === 'FAILED'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-yellow-100 text-yellow-700'
                          }`}>
                            {run.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-sm text-neutral-500">
                          <span>Duration: {formatDuration(run.durationMs)}</span>
                        </div>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-4">
                      <div className="space-y-4">
                        {run.status === 'SUCCESS' && (
                          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                            <div>
                              <div className="text-xs text-neutral-500">Fetched</div>
                              <div className="text-xl font-semibold tabular-nums">{run.fetched}</div>
                            </div>
                            <div>
                              <div className="text-xs text-neutral-500">Imported</div>
                              <div className="text-xl font-semibold tabular-nums text-green-600">{run.imported}</div>
                            </div>
                            <div>
                              <div className="text-xs text-neutral-500">Updated</div>
                              <div className="text-xl font-semibold tabular-nums text-blue-600">{run.updated}</div>
                            </div>
                            <div>
                              <div className="text-xs text-neutral-500">Skipped</div>
                              <div className="text-xl font-semibold tabular-nums text-neutral-400">{run.skipped}</div>
                            </div>
                          </div>
                        )}

                        {run.error && (
                          <Alert variant="destructive">
                            <AlertCircleIcon className="h-4 w-4" />
                            <AlertTitle>Error Details</AlertTitle>
                            <AlertDescription>
                              <ScrollArea className="h-24 w-full mt-2">
                                <pre className="text-xs font-mono">{run.error}</pre>
                              </ScrollArea>
                            </AlertDescription>
                          </Alert>
                        )}

                        <div className="flex items-center justify-between pt-2 text-xs text-neutral-500">
                          <span>Started: {new Date(run.startedAt).toLocaleString()}</span>
                          {run.finishedAt && (
                            <span>Finished: {new Date(run.finishedAt).toLocaleString()}</span>
                          )}
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </div>
      )}

      {!isConfigured && localStats.some(s => s.type === 'ADO_SYNC') && (
        <Alert className="border-amber-200 bg-amber-50">
          <AlertCircleIcon className="h-4 w-4 text-amber-600" />
          <AlertTitle>Configuration Required</AlertTitle>
          <AlertDescription className="text-amber-900">
            Azure DevOps not configured. Connect your workspace in the Azure DevOps tab to enable sync.
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}