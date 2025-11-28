'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/tabs'
import { PageHeader } from '@/components/page-header'
import { EmptyState } from '@/components/empty-state'
import { InfoBox } from '@/components/info-box'
import { Button } from '@/components/button'
import { Activity, RefreshCw } from 'lucide-react'
import type { AgentStatus, WorkerSettings } from '@/lib/db/types/agent.types'

// Import tabs
import AgentLogsViewer from './tabs/logs-tab'
import { WorkersTab } from './tabs/workers-tab'
import { ConfigurationTab } from './tabs/configuration-tab'
import { ActionsTab } from './tabs/actions-tab'


interface AgentDashboardProps {
  workspaceId: string
  initialData: {
    agent: any | null
    status: AgentStatus
    lastHeartbeat: string | null
    workerSettings: WorkerSettings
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
    recentTasks: any[]
    versionInfo: {
      currentVersion: string | null
      recommendedVersion: any | null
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

  // State: not_configured - No API key exists, show setup CTA
  if (initialData.status === 'not_configured') {
    return (
      <div className="space-y-8">
        <PageHeader
          title="Agents"
          description="Background workers for sync and analysis."
        />

        <div className="border border-dashed rounded-lg">
          <EmptyState
            icon={<Activity />}
            title="No agent configured"
            description="Generate an API key and install the agent to enable background sync and AI suggestions."
            primaryAction={{
              label: 'View Installation Guide',
              href: '/settings/agents/install',
            }}
          />
        </div>
      </div>
    )
  }

  // State: awaiting_connection - API key exists but no heartbeat yet
  if (initialData.status === 'awaiting_connection' && initialData.agent) {
    const keyPrefix = initialData.agent.key_prefix || 'agnt_****'

    return (
      <div className="space-y-8">
        <PageHeader
          title="Agents"
          description="Background workers for sync and analysis."
        />

        <InfoBox variant="warning" showIcon>
          <div className="flex items-center justify-between">
            <span>
              Waiting for agent to connect...
              <span className="text-xs ml-2 opacity-75">
                Using key {keyPrefix}...
              </span>
            </span>
            <span className="inline-flex items-center gap-2 text-xs">
              <span className={`h-1.5 w-1.5 rounded-full ${isChecking ? 'bg-amber-600 animate-pulse' : 'bg-amber-400'}`} />
              <Button
                variant="ghost"
                size="sm"
                onClick={checkStatus}
                disabled={isChecking}
                className="h-6 px-2 text-xs"
              >
                <RefreshCw className={`h-3 w-3 mr-1 ${isChecking ? 'animate-spin' : ''}`} />
                Check
              </Button>
            </span>
          </div>
        </InfoBox>

        <div className="border border-dashed rounded-lg">
          <EmptyState
            icon={<Activity />}
            title="Agent not connected"
            description="Install and start the agent using your API key. The agent will automatically connect once running."
            primaryAction={{
              label: 'View Installation Guide',
              href: '/settings/agents/install',
            }}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Agents"
        description="Background workers for sync and analysis."
      />

      {/* Status & Metrics Card */}
      <div className="border rounded-lg overflow-hidden">
        {/* Status Section */}
        <div className="px-4 py-3 border-b">
          {/* Header */}
          <div className="text-xs font-medium text-muted-foreground mb-2">Status</div>

          {/* Status Line */}
          <div className="flex items-center justify-between">
            <span className={`text-sm font-medium ${
              initialData.status === 'online' ? 'text-foreground' :
              initialData.status === 'offline' ? 'text-red-600/60' :
              initialData.status === 'awaiting_connection' ? 'text-amber-600' :
              'text-muted-foreground'
            }`}>
              {initialData.status === 'online' ? 'Agent online' :
               initialData.status === 'offline' ? 'Agent offline' :
               initialData.status === 'awaiting_connection' ? 'Awaiting connection' :
               'No agent'}
            </span>
            <span className="text-xs text-muted-foreground">
              {initialData.lastHeartbeat ?
                (() => {
                  const date = new Date(initialData.lastHeartbeat)
                  const now = new Date()
                  const diff = now.getTime() - date.getTime()
                  const minutes = Math.floor(diff / 60000)
                  const hours = Math.floor(minutes / 60)
                  const days = Math.floor(hours / 24)
                  if (days > 0) return `${days}d ago`
                  if (hours > 0) return `${hours}h ago`
                  if (minutes > 0) return `${minutes}m ago`
                  return 'Just now'
                })() :
                'No heartbeat'}
            </span>
          </div>

          {/* Setup guide - visible when offline */}
          {initialData.status === 'offline' && (
            <div className="mt-2 pt-2 border-t">
              <Link
                href="/settings/agents/install"
                className="text-sm text-blue-600 hover:text-blue-700 hover:underline font-medium"
              >
                Setup guide
              </Link>
            </div>
          )}
        </div>

        {/* Metrics Section */}
        <div className="grid grid-cols-4 divide-x">
          <div className="px-3 py-2.5">
            <p className="text-xs text-muted-foreground">Pending</p>
            <p className="text-2xl font-semibold mt-1">{initialData.taskStats.pending}</p>
          </div>
          <div className="px-3 py-2.5">
            <p className="text-xs text-muted-foreground">Running</p>
            <p className="text-2xl font-semibold mt-1">{initialData.taskStats.running}</p>
          </div>
          <div className="px-3 py-2.5">
            <p className="text-xs text-muted-foreground">Completed</p>
            <p className="text-2xl font-semibold mt-1">{initialData.taskStats.completed}</p>
          </div>
          <div className="px-3 py-2.5">
            <p className="text-xs text-muted-foreground">Failed</p>
            <p className="text-2xl font-semibold mt-1">{initialData.taskStats.failed}</p>
          </div>
        </div>
      </div>

      {/* Configuration Card */}
      <div className="border rounded-lg p-4">
        <Tabs defaultValue="workers" className="w-full">
          <TabsList className="w-full justify-start h-9 bg-muted/50 p-1">
            <TabsTrigger value="workers" className="text-sm">Workers</TabsTrigger>
            <TabsTrigger value="configuration" className="text-sm">Settings</TabsTrigger>
            <TabsTrigger value="actions" className="text-sm">Actions</TabsTrigger>
            <TabsTrigger value="logs" className="text-sm">Logs</TabsTrigger>
          </TabsList>

          <div className="mt-4">
            <TabsContent value="workers" className="mt-0">
              <WorkersTab
                workspaceId={workspaceId}
                workerSettings={initialData.workerSettings}
              />
            </TabsContent>

            <TabsContent value="configuration" className="mt-0">
              <ConfigurationTab
                workspaceId={workspaceId}
                currentConfig={initialData.agent}
                agentEnabled={initialData.agent?.enabled ?? true}
              />
            </TabsContent>

            <TabsContent value="actions" className="mt-0">
              <ActionsTab workspaceId={workspaceId} />
            </TabsContent>

            <TabsContent value="logs" className="mt-0">
              <AgentLogsViewer
                workspaceId={workspaceId}
              />
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  )
}