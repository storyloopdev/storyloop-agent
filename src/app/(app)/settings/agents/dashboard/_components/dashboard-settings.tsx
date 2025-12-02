'use client'

/**
 * DashboardSettings - Client Component
 *
 * Must be client: Uses RefreshButton and StatusPoller client islands.
 * Displays agent health status, activity visualization, and task metrics.
 */

import Link from 'next/link'
import { SettingsCard } from '@/components/settings-card'
import { MetricCard } from '@/components/metric-card'
import { ActivityLine, type ActivityPoint } from '@/components/activity-line'
import type { AgentStatus } from '@/lib/db/types/agent.types'
import { RefreshButton } from './refresh-button'
import { StatusPoller } from './status-poller'

interface DashboardSettingsProps {
  status: AgentStatus
  lastHeartbeat: string | null
  keyPrefix?: string
  taskStats: {
    pending: number
    running: number
    completed: number
    failed: number
    total: number
  }
  activityData: ActivityPoint[]
}

const statusConfig: Record<AgentStatus, { dot: string; label: string }> = {
  online: { dot: 'bg-green-500', label: 'Online' },
  offline: { dot: 'bg-red-500', label: 'Offline' },
  awaiting_connection: { dot: 'bg-amber-500', label: 'Awaiting connection' },
  not_configured: { dot: 'bg-neutral-400', label: 'Not configured' },
}

function formatRelativeTime(dateStr: string | null): string | null {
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

export function DashboardSettings({
  status,
  lastHeartbeat,
  keyPrefix,
  taskStats,
  activityData,
}: DashboardSettingsProps) {
  const config = statusConfig[status]

  // Awaiting connection state - show simplified UI with polling
  if (status === 'awaiting_connection') {
    return (
      <>
        <StatusPoller status={status} />
        <SettingsCard>
          <div className="py-4" role="status" aria-live="polite">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                <div>
                  <span className="text-sm font-medium">Awaiting connection</span>
                  {keyPrefix && (
                    <span className="text-xs text-muted-foreground ml-3">
                      Key: {keyPrefix}...
                    </span>
                  )}
                </div>
              </div>
              <RefreshButton />
            </div>
            <div className="mt-3">
              <Link
                href="/settings/agents/install"
                className="text-sm text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
              >
                Installation guide
              </Link>
            </div>
          </div>
        </SettingsCard>
      </>
    )
  }

  // Online/Offline state - show full dashboard
  return (
    <>
      <StatusPoller status={status} />

      {/* Status & Activity Section */}
      <SettingsCard>
        <div className="py-4 border-b border-border/40" role="status" aria-live="polite">
          <div className="flex items-center gap-3">
            <span className={`h-2.5 w-2.5 rounded-full ${config.dot}`} />
            <div>
              <span className="text-sm font-medium">{config.label}</span>
              {formatRelativeTime(lastHeartbeat) && (
                <span className="text-xs text-muted-foreground ml-3">
                  {formatRelativeTime(lastHeartbeat)}
                </span>
              )}
            </div>
          </div>

          {/* Activity Line */}
          <div className="mt-3">
            <ActivityLine
              data={activityData}
              range="24h"
              height={24}
              buckets={48}
            />
          </div>

          {/* Setup guide - visible when offline */}
          {status === 'offline' && (
            <div className="mt-3">
              <Link
                href="/settings/agents/install"
                className="text-sm text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
              >
                Installation guide
              </Link>
            </div>
          )}
        </div>

        {/* Metrics Section */}
        <div
          className="grid grid-cols-4 gap-3 py-4"
          role="group"
          aria-label="Task statistics"
        >
          <MetricCard
            value={taskStats.pending}
            label="Pending"
            variant="neutral"
          />
          <MetricCard
            value={taskStats.running}
            label="Running"
            variant="neutral"
          />
          <MetricCard
            value={taskStats.completed}
            label="Completed"
            variant="success"
          />
          <MetricCard
            value={taskStats.failed}
            label="Failed"
            variant={taskStats.failed > 0 ? 'error' : 'neutral'}
          />
        </div>
      </SettingsCard>
    </>
  )
}
