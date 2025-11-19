'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { formatDistanceToNow } from 'date-fns'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  AlertCircle,
  CheckCircle,
  Circle,
  Clock,
  Download,
  Key,
  Loader2,
  Play,
  RefreshCw,
  Settings,
  XCircle,
} from 'lucide-react'
import type { AgentStatus } from '@/lib/db/types/agent.types'
import AddAgentDialog from './AddAgentDialog'
import AgentLogsViewer from './AgentLogsViewer'
import AgentConfigForm from './AgentConfigForm'
import { rotateAgentKeyAction, toggleAgentAction, triggerTaskAction } from './actions'

interface AgentDashboardProps {
  initialData: {
    agent: any | null
    status: AgentStatus
    lastHeartbeat: string | null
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

export default function AgentDashboard({ initialData }: AgentDashboardProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)

  const getStatusIcon = (status: AgentStatus) => {
    switch (status) {
      case 'online':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'warning':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />
      case 'offline':
        return <XCircle className="h-4 w-4 text-red-500" />
      default:
        return <Circle className="h-4 w-4 text-gray-400" />
    }
  }

  const getStatusBadge = (status: AgentStatus) => {
    const variants: Record<AgentStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      online: 'default',
      warning: 'secondary',
      offline: 'destructive',
      not_installed: 'outline',
    }

    return (
      <Badge variant={variants[status]} className="gap-1">
        {getStatusIcon(status)}
        <span className="capitalize">{status.replace('_', ' ')}</span>
      </Badge>
    )
  }

  const handleRotateKey = async () => {
    if (!confirm('Are you sure you want to rotate the API key? The agent will need to be updated with the new key.')) {
      return
    }

    startTransition(async () => {
      const result = await rotateAgentKeyAction({
        workspaceId: initialData.agent.workspace_id,
      })

      if (result?.data) {
        // Show new key to user with copy instructions
        alert(`New API key generated:\n\n${result.data.apiKey}\n\nPlease update your agent configuration with this key.`)
      } else if (result?.serverError) {
        alert(`Failed to rotate API key: ${result.serverError}`)
      }
    })
  }

  const handleEnableDisable = async () => {
    const newEnabledState = !initialData.agent?.enabled

    startTransition(async () => {
      const result = await toggleAgentAction({
        workspaceId: initialData.agent.workspace_id,
        enabled: newEnabledState,
      })

      if (result?.serverError) {
        alert(`Failed to ${newEnabledState ? 'enable' : 'disable'} agent: ${result.serverError}`)
      }
    })
  }

  const handleManualSync = async () => {
    startTransition(async () => {
      const result = await triggerTaskAction({
        workspaceId: initialData.agent.workspace_id,
        taskType: 'ado_sync',
      })

      if (result?.data) {
        alert('ADO sync task created successfully')
      } else if (result?.serverError) {
        alert(`Failed to trigger sync: ${result.serverError}`)
      }
    })
  }

  if (initialData.status === 'not_installed') {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2">
                  <Circle className="h-5 w-5 text-muted-foreground" />
                  No Agent Installed
                </CardTitle>
                <CardDescription className="max-w-2xl">
                  Agents run in your infrastructure and handle background tasks like Azure DevOps synchronization and AI-powered clarity suggestions.
                  They poll this backend every 30 seconds for work, keeping your credentials secure in your environment.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 space-y-3">
              <h4 className="font-medium text-sm">What agents do:</h4>
              <ul className="text-sm text-muted-foreground space-y-1.5 ml-4">
                <li className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                  <span>Sync work items from Azure DevOps (metadata only)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                  <span>Generate AI clarity suggestions using your Azure OpenAI deployment</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                  <span>Calculate consensus on votes to determine next actions</span>
                </li>
              </ul>
            </div>

            <div className="pt-2">
              <Button onClick={() => setIsAddDialogOpen(true)} size="lg">
                <Download className="mr-2 h-4 w-4" />
                Set Up Agent
              </Button>
            </div>
          </CardContent>
        </Card>

        <AddAgentDialog
          open={isAddDialogOpen}
          onOpenChange={setIsAddDialogOpen}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Status Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <CardTitle>Agent Status</CardTitle>
              <CardDescription>
                {initialData.agent?.name || initialData.agent?.key_prefix || 'Workspace Agent'}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {getStatusBadge(initialData.status)}
              <Button
                size="sm"
                variant="outline"
                onClick={handleEnableDisable}
                disabled={isPending}
              >
                {isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                {initialData.agent?.enabled ? 'Disable' : 'Enable'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-5">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Version</p>
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium font-mono">
                  {initialData.versionInfo.currentVersion || 'Unknown'}
                </p>
                {initialData.versionInfo.recommendedVersion &&
                  initialData.versionInfo.currentVersion !== initialData.versionInfo.recommendedVersion.version && (
                    <Badge variant="secondary" className="text-xs">
                      v{initialData.versionInfo.recommendedVersion.version} available
                    </Badge>
                  )}
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Last Heartbeat</p>
              <p className="text-sm font-medium">
                {initialData.lastHeartbeat
                  ? formatDistanceToNow(new Date(initialData.lastHeartbeat), { addSuffix: true })
                  : 'Never'}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">API Key</p>
              <p className="text-sm font-medium font-mono">
                {initialData.agent?.key_prefix}***
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Tasks Today</p>
              <p className="text-sm font-medium">
                {initialData.activitySummary.tasks_completed} completed
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Errors Today</p>
              <p className="text-sm font-medium">
                {initialData.activitySummary.errors} errors
              </p>
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <Button size="sm" variant="outline" onClick={handleRotateKey} disabled={isPending}>
              {isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Key className="mr-2 h-4 w-4" />
              )}
              Rotate Key
            </Button>
            <Button size="sm" variant="outline" onClick={handleManualSync} disabled={isPending}>
              {isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Play className="mr-2 h-4 w-4" />
              )}
              Run Sync Now
            </Button>
            <Button size="sm" variant="outline" onClick={() => router.refresh()}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Task Statistics */}
      <Card>
        <CardHeader>
          <CardTitle>Task Queue</CardTitle>
          <CardDescription>Current task processing status</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-5">
            <div className="text-center">
              <p className="text-2xl font-bold">{initialData.taskStats.pending}</p>
              <p className="text-sm text-muted-foreground">Pending</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{initialData.taskStats.running}</p>
              <p className="text-sm text-muted-foreground">Running</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">
                {initialData.taskStats.completed}
              </p>
              <p className="text-sm text-muted-foreground">Completed</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-red-600">
                {initialData.taskStats.failed}
              </p>
              <p className="text-sm text-muted-foreground">Failed</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{initialData.taskStats.total}</p>
              <p className="text-sm text-muted-foreground">Total</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabbed Content */}
      <Tabs defaultValue="tasks" className="space-y-4">
        <TabsList>
          <TabsTrigger value="tasks">Recent Tasks</TabsTrigger>
          <TabsTrigger value="logs">Logs</TabsTrigger>
          <TabsTrigger value="config">Configuration</TabsTrigger>
        </TabsList>

        <TabsContent value="tasks" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Tasks</CardTitle>
              <CardDescription>Last 10 tasks processed by the agent</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {initialData.recentTasks.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No tasks yet</p>
                ) : (
                  initialData.recentTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-medium">{task.task_type}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
                        </p>
                      </div>
                      <Badge
                        variant={
                          task.status === 'COMPLETED'
                            ? 'default'
                            : task.status === 'FAILED'
                            ? 'destructive'
                            : 'secondary'
                        }
                      >
                        {task.status}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs">
          <AgentLogsViewer workspaceId={initialData.agent?.workspace_id} />
        </TabsContent>

        <TabsContent value="config">
          <AgentConfigForm
            workspaceId={initialData.agent?.workspace_id}
            currentConfig={{
              enabledTaskTypes: initialData.agent?.enabled_task_types || [],
              pollIntervalMs: initialData.agent?.poll_interval_ms || 30000,
              heartbeatIntervalMs: initialData.agent?.heartbeat_interval_ms || 60000,
              maxConcurrentTasks: initialData.agent?.max_concurrent_tasks || 1,
            }}
          />
        </TabsContent>
      </Tabs>

      <AddAgentDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
      />
    </div>
  )
}