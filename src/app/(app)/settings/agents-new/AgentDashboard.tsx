'use client'

import { useState } from 'react'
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
  }
}

export default function AgentDashboard({ initialData }: AgentDashboardProps) {
  const router = useRouter()
  const [isRotating, setIsRotating] = useState(false)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEnabling, setIsEnabling] = useState(false)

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

    setIsRotating(true)
    try {
      const response = await fetch(`/api/admin/agents/${initialData.agent?.id}/rotate`, {
        method: 'POST',
      })

      if (!response.ok) {
        throw new Error('Failed to rotate key')
      }

      const data = await response.json()

      // Show new key to user with copy instructions
      alert(`New API key generated:\n\n${data.api_key}\n\nPlease update your agent configuration with this key.`)

      router.refresh()
    } catch (error) {
      console.error('Error rotating key:', error)
      alert('Failed to rotate API key')
    } finally {
      setIsRotating(false)
    }
  }

  const handleEnableDisable = async () => {
    const isEnabling = !initialData.agent?.enabled
    setIsEnabling(true)

    try {
      const endpoint = isEnabling ? 'enable' : 'disable'
      const response = await fetch(`/api/admin/agents/${initialData.agent?.id}/${endpoint}`, {
        method: 'POST',
      })

      if (!response.ok) {
        throw new Error(`Failed to ${endpoint} agent`)
      }

      router.refresh()
    } catch (error) {
      console.error('Error toggling agent:', error)
      alert(`Failed to ${isEnabling ? 'enable' : 'disable'} agent`)
    } finally {
      setIsEnabling(false)
    }
  }

  const handleManualSync = async () => {
    try {
      const response = await fetch('/api/admin/agents/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task_type: 'ado_sync' }),
      })

      if (!response.ok) {
        throw new Error('Failed to trigger sync')
      }

      alert('ADO sync task created successfully')
      router.refresh()
    } catch (error) {
      console.error('Error triggering sync:', error)
      alert('Failed to trigger sync')
    }
  }

  if (initialData.status === 'not_installed') {
    return (
      <div className="space-y-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>No Agent Installed</AlertTitle>
          <AlertDescription>
            Install an agent to enable background synchronization with Azure DevOps and AI-powered suggestions.
          </AlertDescription>
        </Alert>

        <Card>
          <CardHeader>
            <CardTitle>Get Started</CardTitle>
            <CardDescription>
              Install an agent in your infrastructure to process background tasks
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <Download className="mr-2 h-4 w-4" />
              Install Agent
            </Button>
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
                disabled={isEnabling}
              >
                {isEnabling ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                {initialData.agent?.enabled ? 'Disable' : 'Enable'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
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
            <Button size="sm" variant="outline" onClick={handleRotateKey} disabled={isRotating}>
              {isRotating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Key className="mr-2 h-4 w-4" />
              )}
              Rotate Key
            </Button>
            <Button size="sm" variant="outline" onClick={handleManualSync}>
              <Play className="mr-2 h-4 w-4" />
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