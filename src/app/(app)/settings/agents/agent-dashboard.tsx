'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/card'
import { PageHeader } from '@/components/page-header'
import { InfoBox } from '@/components/info-box'
import { Button } from '@/components/button'
import { MetricCard } from '@/components/metric-card'
import { ActivityLine, type ActivityPoint } from '@/components/activity-line'
import { RefreshCw } from 'lucide-react'
import type { AgentKey, AgentTask, AgentStatus, WorkerSettings } from '@/lib/db/types/agent.types'
import type { VersionWithRollout } from '@/lib/db/queries/agent-versions'
import type { ReviewFieldConfig } from '@shared/review-fields'

// Import section components
import AgentLogsViewer from './tabs/logs-tab'
import { WorkersTab } from './tabs/workers-tab'
import { ConfigurationTab } from './tabs/configuration-tab'
import { ActionsTab } from './tabs/actions-tab'
import { ExclusionsSection } from './sections/exclusions-section'


interface AgentDashboardProps {
  workspaceId: string
  initialData: {
    agent: AgentKey | null
    status: AgentStatus
    lastHeartbeat: string | null
    workerSettings: WorkerSettings
    agentConfig: {
      heartbeatIntervalMs: number
      taskPollIntervalMs: number
      maxConcurrentTasks: number
    } | null
    reviewFields: ReviewFieldConfig[]
    taskStats: {
      pending: number
      running: number
      completed: number
      failed: number
      total: number
    }
    activitySummary: {
      total_signals: number
      heartbeats: number
      tasks_started: number
      tasks_completed: number
      tasks_failed: number
      errors: number
      last_activity: string | null
    }
    activityData: ActivityPoint[]
    recentTasks: AgentTask[]
    versionInfo: {
      currentVersion: string | null
      recommendedVersion: VersionWithRollout | null
    }
  }
}

export default function AgentDashboard({ workspaceId, initialData }: AgentDashboardProps) {
  const router = useRouter()
  const [isChecking, setIsChecking] = useState(false)

  // Check agent status (for polling in awaiting_connection state)
  const checkStatus = useCallback(async () => {
    setIsChecking(true)
    try {
      const response = await fetch('/api/workspace/agent-status')
      const data = await response.json()
      if (data.status === 'online') {
        router.refresh()
      }
    } catch (error) {
      console.error('Failed to check agent status:', error)
    } finally {
      setIsChecking(false)
    }
  }, [router])

  // Auto-poll every 5 seconds when awaiting connection
  useEffect(() => {
    if (initialData.status !== 'awaiting_connection') return
    const poll = setInterval(checkStatus, 5000)
    return () => clearInterval(poll)
  }, [initialData.status, checkStatus])

  // Helper to format relative time - returns null if no heartbeat (let visual tell the story)
  const formatRelativeTime = (dateStr: string | null) => {
    if (!dateStr) return null
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)
    if (days > 0) return `${days}d ago`
    if (hours > 0) return `${hours}h ago`
    if (minutes > 0) return `${minutes}m ago`
    return 'Just now'
  }

  // Status color mapping
  const statusConfig: Record<AgentStatus, { dot: string; label: string }> = {
    online: { dot: 'bg-green-500', label: 'Online' },
    offline: { dot: 'bg-red-500', label: 'Offline' },
    awaiting_connection: { dot: 'bg-amber-500', label: 'Awaiting connection' },
    not_configured: { dot: 'bg-neutral-400', label: 'Not configured' },
  }

  // State: not_configured - No API key exists, show subtle setup prompt
  if (initialData.status === 'not_configured') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Agents"
          description="Background workers for sync and analysis."
        />

        <InfoBox variant="muted">
          <p className="text-sm">
            Generate an API key to enable background sync and AI suggestions.{' '}
            <Link
              href="/settings/agents/install"
              className="font-medium hover:underline underline-offset-4"
            >
              View setup guide
            </Link>
          </p>
        </InfoBox>
      </div>
    )
  }

  // State: awaiting_connection - API key exists but no heartbeat yet
  if (initialData.status === 'awaiting_connection' && initialData.agent) {
    const keyPrefix = initialData.agent.key_prefix || 'agnt_****'

    return (
      <div className="space-y-6">
        <PageHeader
          title="Agents"
          description="Background workers for sync and analysis."
        />

        <Card>
          {/* Status Section */}
          <CardContent className="py-4" role="status" aria-live="polite">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                <div>
                  <span className="text-sm font-medium">Awaiting connection</span>
                  <span className="text-xs text-muted-foreground ml-3">
                    Key: {keyPrefix}...
                  </span>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={checkStatus}
                disabled={isChecking}
                className="h-7 px-2 text-xs"
              >
                <RefreshCw className={`h-3 w-3 mr-1.5 ${isChecking ? 'animate-spin' : ''}`} />
                Check
              </Button>
            </div>
            <div className="mt-3">
              <Link
                href="/settings/agents/install"
                className="text-sm text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
              >
                Installation guide
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const config = statusConfig[initialData.status]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agents"
        description="Background workers for sync and analysis."
      />

      {/* Status & Metrics Card */}
      <Card>
        {/* Status Section */}
        <CardContent className="py-4 border-b border-border" role="status" aria-live="polite">
          {/* Status Line */}
          <div className="flex items-center gap-3">
            <span className={`h-2.5 w-2.5 rounded-full ${config.dot}`} />
            <div>
              <span className="text-sm font-medium">{config.label}</span>
              {formatRelativeTime(initialData.lastHeartbeat) && (
                <span className="text-xs text-muted-foreground ml-3">
                  {formatRelativeTime(initialData.lastHeartbeat)}
                </span>
              )}
            </div>
          </div>

          {/* Activity Line */}
          <div className="mt-3">
            <ActivityLine
              data={initialData.activityData}
              range="24h"
              height={24}
              buckets={48}
            />
          </div>

          {/* Setup guide - visible when offline */}
          {initialData.status === 'offline' && (
            <div className="mt-3">
              <Link
                href="/settings/agents/install"
                className="text-sm text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
              >
                Installation guide
              </Link>
            </div>
          )}
        </CardContent>

        {/* Metrics Section */}
        <CardContent
          className="grid grid-cols-4 gap-3 py-4"
          role="group"
          aria-label="Task statistics"
        >
          <MetricCard
            value={initialData.taskStats.pending}
            label="Pending"
            variant="neutral"
          />
          <MetricCard
            value={initialData.taskStats.running}
            label="Running"
            variant="neutral"
          />
          <MetricCard
            value={initialData.taskStats.completed}
            label="Completed"
            variant="success"
          />
          <MetricCard
            value={initialData.taskStats.failed}
            label="Failed"
            variant={initialData.taskStats.failed > 0 ? 'error' : 'neutral'}
          />
        </CardContent>
      </Card>

      {/* Section: Workers */}
      <Card id="workers" className="scroll-mt-20">
        <CardHeader>
          <CardTitle>Workers</CardTitle>
          <CardDescription>Configure background task workers</CardDescription>
        </CardHeader>
        <CardContent>
          <WorkersTab
            workspaceId={workspaceId}
            workerSettings={initialData.workerSettings}
          />
        </CardContent>
      </Card>

      {/* Section: Configuration */}
      <Card id="configuration" className="scroll-mt-20">
        <CardHeader>
          <CardTitle>Configuration</CardTitle>
          <CardDescription>API key and agent settings</CardDescription>
        </CardHeader>
        <CardContent>
          <ConfigurationTab
            workspaceId={workspaceId}
            currentConfig={initialData.agentConfig}
            agentEnabled={initialData.agent?.enabled ?? true}
          />
        </CardContent>
      </Card>

      {/* Section: Exclusions */}
      <Card id="exclusions" className="scroll-mt-20">
        <CardHeader>
          <CardTitle>Exclusions</CardTitle>
          <CardDescription>Configure rules to skip work items during sync</CardDescription>
        </CardHeader>
        <CardContent>
          <ExclusionsSection
            workspaceId={workspaceId}
            reviewFields={initialData.reviewFields}
            exclusionRules={initialData.workerSettings.filter?.exclusion_rules ?? []}
          />
        </CardContent>
      </Card>

      {/* Section: Actions */}
      <Card id="actions" className="scroll-mt-20">
        <CardHeader>
          <CardTitle>Actions</CardTitle>
          <CardDescription>Manual sync and maintenance tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <ActionsTab workspaceId={workspaceId} />
        </CardContent>
      </Card>

      {/* Section: Logs */}
      <Card id="logs" className="scroll-mt-20">
        <CardHeader>
          <CardTitle>Logs</CardTitle>
          <CardDescription>Agent activity and signal history</CardDescription>
        </CardHeader>
        <CardContent>
          <AgentLogsViewer workspaceId={workspaceId} />
        </CardContent>
      </Card>
    </div>
  )
}