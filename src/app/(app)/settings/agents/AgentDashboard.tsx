'use client'

import { useState, useTransition, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { formatDistanceToNow } from 'date-fns'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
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
  Play,
  RefreshCw,
  Download,
  RotateCw,
  Power,
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  MoreVertical,
  BookOpen,
} from 'lucide-react'
import type { AgentStatus } from '@/lib/db/types/agent.types'
import { createBrowserSupabaseClient } from '@/lib/supabase/client'

// Import new components
import { StatusHeader } from './components/StatusHeader'
import { SuccessScreen } from './components/SuccessScreen'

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

  const handleManualSync = async () => {
    startTransition(async () => {
      const result = await triggerTaskAction({
        workspaceId: initialData.agent.workspace_id,
        taskType: 'ado_sync',
      })

      if (result?.data) {
        alert('ADO sync task created successfully')
        router.refresh()
      } else if (result?.serverError) {
        alert(`Failed to trigger sync: ${result.serverError}`)
      }
    })
  }

  // Configuration for the setup flow
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'
  const version = initialData.versionInfo.recommendedVersion?.version || '1.0.0'
  const downloadUrl = initialData.versionInfo.recommendedVersion?.binary_url ||
    `https://github.com/r-wa/adno/releases/download/agent-v${version}/adno-agent-windows-x64.exe`
  const checksumUrl = `${downloadUrl}.sha256`

  // Not Installed State - Auto-navigate to setup
  useEffect(() => {
    if (initialData.status === 'not_installed' && !showSuccessScreen) {
      router.push('/settings/agents/install')
    }
  }, [initialData.status, showSuccessScreen, router])

  if (initialData.status === 'not_installed') {
    // Show success celebration when first heartbeat is detected
    if (showSuccessScreen) {
      return (
        <div className="space-y-6">
          {/* Page Header */}
          <div>
            <h1 className="text-xl font-semibold text-neutral-900">Workspace Agent</h1>
            <p className="text-sm text-neutral-500 mt-1">
              Run background tasks for ADO sync and AI suggestions
            </p>
          </div>

          <SuccessScreen taskStats={initialData.taskStats} />
        </div>
      )
    }

    // Empty state - encourages setup
    return (
      <div className="space-y-6">
        {/* Page Header */}
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">Workspace Agent</h1>
          <p className="text-sm text-neutral-500 mt-1">
            Run background tasks for ADO sync and AI suggestions
          </p>
        </div>

        {/* Empty State */}
        <div className="flex flex-col items-center justify-center py-16 px-4 border-2 border-dashed border-neutral-200 rounded-lg">
          <div className="h-12 w-12 rounded-full bg-neutral-100 flex items-center justify-center mb-4">
            <Activity className="h-6 w-6 text-neutral-400" />
          </div>
          <h3 className="text-base font-medium text-neutral-900 mb-1">
            No agent configured
          </h3>
          <p className="text-sm text-neutral-600 text-center max-w-md mb-4">
            Set up your workspace agent to enable background processing for ADO sync and AI suggestions
          </p>
          <Button onClick={() => router.push('/settings/agents/install')}>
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
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Workspace Agent</h1>
        <p className="text-sm text-neutral-500 mt-1">
          Run background tasks for ADO sync and AI suggestions
        </p>
      </div>

      {/* Compact Status Bar with Actions */}
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <StatusHeader
            status={initialData.status}
            lastHeartbeat={initialData.lastHeartbeat}
            agentVersion={initialData.versionInfo.currentVersion}
            recommendedVersion={hasUpdate ? initialData.versionInfo.recommendedVersion.version : null}
            downloadUrl={hasUpdate ? initialData.versionInfo.recommendedVersion.binary_url : null}
          />
        </div>

        {/* Agent Actions Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              disabled={isPending}
              className="h-8 w-8 p-0 mt-[22px]"
            >
              <MoreVertical className="h-4 w-4" />
              <span className="sr-only">Open agent actions menu</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem
              onClick={handleEnableDisable}
              disabled={isPending}
            >
              <Power className="mr-2 h-4 w-4" />
              {initialData.agent?.enabled ? 'Disable Agent' : 'Enable Agent'}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => setShowRotateKeyDialog(true)}
              disabled={isPending}
            >
              <RotateCw className="mr-2 h-4 w-4" />
              Rotate API Key
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => router.push('/settings/agents/install')}
            >
              <BookOpen className="mr-2 h-4 w-4" />
              Installation Instructions
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>


      {/* Background Tasks Section - Only show when agent is online */}
      {initialData.status === 'online' && (
        <Card className="rounded-md shadow-none">
          <CardContent className="pt-5">
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium">Background Tasks</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Trigger background operations for this workspace
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="default"
                  onClick={handleManualSync}
                  disabled={isPending || !initialData.agent?.enabled}
                >
                  {isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="mr-2 h-4 w-4" />
                  )}
                  Run ADO Sync
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => router.refresh()}
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Refresh Status
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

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
              onClick={() => setShowRotateKeyDialog(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={handleRotateKey}
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Rotating...
                </>
              ) : (
                'Rotate Key'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Unified Metrics & Activity Card */}
      <Card className="rounded-md shadow-none">
        <CardHeader className="pb-4">
          <CardTitle>Metrics & Activity</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {/* Task metrics with dividers */}
          <div className="grid grid-cols-4 divide-x divide-neutral-200">
            <div className="pr-4">
              <p className="text-xs font-medium text-neutral-500 mb-1.5">Pending</p>
              <p className="text-2xl font-semibold tabular-nums">{initialData.taskStats.pending}</p>
            </div>
            <div className="px-4">
              <p className="text-xs font-medium text-neutral-500 mb-1.5">Running</p>
              <p className="text-2xl font-semibold tabular-nums">{initialData.taskStats.running}</p>
            </div>
            <div className="px-4">
              <p className="text-xs font-medium text-neutral-500 mb-1.5">Completed</p>
              <p className="text-2xl font-semibold tabular-nums">{initialData.taskStats.completed}</p>
            </div>
            <div className="pl-4">
              <p className="text-xs font-medium text-neutral-500 mb-1.5">Failed</p>
              <p className="text-2xl font-semibold tabular-nums">{initialData.taskStats.failed}</p>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-neutral-200 my-5" />

          {/* Activity summary */}
          <div>
            <p className="text-xs font-medium text-neutral-500 mb-2">Last 24 hours</p>
            <p className="text-sm text-neutral-700">
              {initialData.activitySummary.total_signals} signals · {initialData.activitySummary.tasks_started} tasks · {initialData.activitySummary.errors > 0 && `${initialData.activitySummary.errors} errors`}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Logs & Configuration Tabbed Card */}
      <Card className="rounded-md shadow-none">
        <CardContent className="pt-5">
          <Tabs defaultValue="logs">
            <TabsList>
              <TabsTrigger value="logs">Agent Logs</TabsTrigger>
              <TabsTrigger value="config">Configuration</TabsTrigger>
            </TabsList>

            <TabsContent value="logs">
              <AgentLogsViewer
                workspaceId={initialData.agent?.workspace_id}
              />
            </TabsContent>

            <TabsContent value="config">
              <AgentConfigForm
                workspaceId={initialData.agent?.workspace_id}
                currentConfig={initialData.agent}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}