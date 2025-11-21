'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Loader2,
  RotateCw,
  Power,
  Activity,
  MoreVertical,
  BookOpen,
} from 'lucide-react'
import { HeartbeatDivider } from '@/components/ui/heartbeat'
import type { AgentStatus } from '@/lib/db/types/agent.types'
import { createBrowserSupabaseClient } from '@/lib/supabase/client'

// Import components
import { StatusHeader } from './components/status-header'
import { SuccessScreen } from './components/success-screen'

// Import tabs
import AgentLogsViewer from './tabs/logs-tab'
import { WorkersTab } from './tabs/workers-tab'
import { ConfigurationTab } from './tabs/configuration-tab'
import { ActionsTab } from './tabs/actions-tab'

import { rotateAgentKeyAction, toggleAgentAction } from './actions'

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
  const [showSuccessScreen, setShowSuccessScreen] = useState(false)
  const [showRotateKeyDialog, setShowRotateKeyDialog] = useState(false)

  // Real-time subscription for agent heartbeats (only in not_installed state)
  // Note: We subscribe to all agent_signals for any workspace since we don't have
  // workspace_id in not_installed state. The page refresh will show the correct state.
  useEffect(() => {
    if (initialData.status !== 'not_installed') {
      return
    }

    try {
      const supabase = createBrowserSupabaseClient()

      // Subscribe to agent_signals table - when ANY signal comes in, check for connection
      const channel = supabase
        .channel('agent-heartbeats-global')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'agent_signals',
          },
          () => {
            // First heartbeat detected! Show success screen
            setShowSuccessScreen(true)

            // Auto-transition to dashboard after 2 seconds
            setTimeout(() => {
              router.refresh()
            }, 2000)
          }
        )
        .subscribe((status, err) => {
          if (err) {
            console.error('Supabase subscription error:', err)
          }
          if (status === 'SUBSCRIBED') {
            console.log('Successfully subscribed to agent heartbeats')
          }
        })

      return () => {
        supabase.removeChannel(channel)
      }
    } catch (error) {
      console.error('Failed to create Supabase subscription:', error)
    }
  }, [initialData.status, router])

  const handleRotateKey = async () => {
    startTransition(async () => {
      const result = await rotateAgentKeyAction({
        workspaceId: initialData.agent.workspace_id,
      })

      if (result?.data) {
        // Navigate to install page with new API key
        router.push(`/settings/agents/install?apiKey=${encodeURIComponent(result.data.apiKey)}`)
      } else if (result?.serverError) {
        alert(`Failed to rotate API key: ${result.serverError}`)
      }
    })
    setShowRotateKeyDialog(false)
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
      } else {
        router.refresh()
      }
    })
  }

  // Auto-navigate to setup
  useEffect(() => {
    if (initialData.status === 'not_installed' && !showSuccessScreen) {
      router.push('/settings/agents/install')
    }
  }, [initialData.status, showSuccessScreen, router])

  if (initialData.status === 'not_installed') {
    if (showSuccessScreen) {
      return (
        <div className="space-y-4">
          <div>
            <h1 className="text-lg font-semibold">Workspace Agent</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Run background tasks for ADO sync and AI suggestions
            </p>
          </div>
          <SuccessScreen taskStats={initialData.taskStats} />
        </div>
      )
    }

    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-lg font-semibold">Workspace Agent</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Run background tasks for ADO sync and AI suggestions
          </p>
        </div>

        <div className="flex flex-col items-center justify-center py-12 px-4 border border-dashed rounded">
          <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center mb-3">
            <Activity className="h-5 w-5 text-muted-foreground" />
          </div>
          <h3 className="text-sm font-medium mb-1">
            No agent configured
          </h3>
          <p className="text-xs text-muted-foreground text-center max-w-sm mb-3">
            Set up your workspace agent to enable background processing
          </p>
          <Button size="sm" onClick={() => router.push('/settings/agents/install')}>
            Set Up Agent
          </Button>
        </div>
      </div>
    )
  }

  // Dashboard State (Agent Running)
  const hasUpdate = initialData.versionInfo.recommendedVersion &&
    initialData.versionInfo.currentVersion !== initialData.versionInfo.recommendedVersion.version

  return (
    <div className="space-y-3">
      {/* Page Header */}
      <div>
        <h1 className="text-lg font-semibold">Workspace Agent</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Run background tasks for ADO sync and AI suggestions
        </p>
      </div>

      {/* Rotate API Key Confirmation Dialog */}
      <Dialog open={showRotateKeyDialog} onOpenChange={setShowRotateKeyDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rotate API Key</DialogTitle>
            <DialogDescription>
              Are you sure you want to rotate the API key? The agent will need to be updated with the new key.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowRotateKeyDialog(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleRotateKey}
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                  Rotating...
                </>
              ) : (
                'Rotate Key'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Status & Metrics Card */}
      <div className="border rounded-lg overflow-hidden">
        {/* Status Section */}
        <div className="px-4 py-3 border-b">
          {/* Header with Status and Menu */}
          <div className="flex items-center justify-between mb-2">
            <div className="text-xs font-medium text-muted-foreground">Status</div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={isPending}
                  className="h-6 w-6 p-0 -mr-2"
                >
                  <MoreVertical className="h-3.5 w-3.5" />
                  <span className="sr-only">Open agent actions menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onClick={handleEnableDisable}
                  disabled={isPending}
                >
                  <Power className="mr-2 h-3 w-3" />
                  {initialData.agent?.enabled ? 'Disable Agent' : 'Enable Agent'}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => setShowRotateKeyDialog(true)}
                  disabled={isPending}
                >
                  <RotateCw className="mr-2 h-3 w-3" />
                  Rotate API Key
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => router.push('/settings/agents/install')}
                >
                  <BookOpen className="mr-2 h-3 w-3" />
                  Installation Instructions
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Status Line */}
          <div className="flex items-center justify-between">
            <span className={`text-sm font-medium ${
              initialData.status === 'online' ? 'text-foreground' :
              initialData.status === 'offline' ? 'text-red-600/60' :
              initialData.status === 'warning' ? 'text-yellow-600/80' :
              'text-muted-foreground'
            }`}>
              {initialData.status === 'online' ? 'Agent online' :
               initialData.status === 'offline' ? 'Agent offline' :
               initialData.status === 'warning' ? 'Agent warning' :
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

          {/* Version Info (if exists) */}
          {(initialData.versionInfo.currentVersion || hasUpdate) && (
            <>
              <HeartbeatDivider status={initialData.status} />
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {initialData.versionInfo.currentVersion && hasUpdate ? (
                  <>
                    <span>v{initialData.versionInfo.currentVersion}</span>
                    <span>•</span>
                    {initialData.versionInfo.recommendedVersion.binary_url ? (
                      <button
                        onClick={() => window.open(initialData.versionInfo.recommendedVersion.binary_url, '_blank')}
                        className="text-blue-600 hover:text-blue-700 font-medium"
                      >
                        Update to v{initialData.versionInfo.recommendedVersion.version}
                      </button>
                    ) : (
                      <span className="text-blue-600">v{initialData.versionInfo.recommendedVersion.version} available</span>
                    )}
                  </>
                ) : initialData.versionInfo.currentVersion ? (
                  <span>v{initialData.versionInfo.currentVersion}</span>
                ) : null}
              </div>
            </>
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
                workspaceId={initialData.agent?.workspace_id}
                enabledWorkers={initialData.agent?.enabled_task_types || []}
              />
            </TabsContent>

            <TabsContent value="configuration" className="mt-0">
              <ConfigurationTab
                workspaceId={initialData.agent?.workspace_id}
                currentConfig={initialData.agent}
              />
            </TabsContent>

            <TabsContent value="actions" className="mt-0">
              <ActionsTab
                workspaceId={initialData.agent?.workspace_id}
                agentEnabled={initialData.agent?.enabled || false}
                agentStatus={initialData.status}
              />
            </TabsContent>

            <TabsContent value="logs" className="mt-0">
              <AgentLogsViewer
                workspaceId={initialData.agent?.workspace_id}
              />
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  )
}