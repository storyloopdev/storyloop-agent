'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Loader2, Play } from 'lucide-react'
import { triggerTaskAction } from '../actions'

interface ActionsTabProps {
  workspaceId: string
  agentEnabled: boolean
  agentStatus: 'online' | 'offline' | 'warning' | 'not_installed'
}

const MANUAL_ACTIONS = [
  {
    id: 'ado_sync',
    name: 'Fetcher',
    description: 'Pull new work items from Azure DevOps',
    taskType: 'ado_sync'
  }
]

export function ActionsTab({ workspaceId, agentEnabled, agentStatus }: ActionsTabProps) {
  const [isPending, startTransition] = useTransition()
  const [runningAction, setRunningAction] = useState<string | null>(null)

  const handleRunAction = async (taskType: string) => {
    setRunningAction(taskType)

    startTransition(async () => {
      try {
        const result = await triggerTaskAction({
          workspaceId,
          taskType: taskType as 'ado_sync' | 'clarity_suggestion' | 'consensus_evaluation'
        })

        if (result?.serverError) {
          console.error(`Failed to trigger ${taskType}:`, result.serverError)
        }
      } finally {
        setRunningAction(null)
      }
    })
  }

  const isDisabled = !agentEnabled || agentStatus !== 'online'

  return (
    <div className="space-y-2">
      {MANUAL_ACTIONS.map((action) => {
        const isRunning = runningAction === action.taskType

        return (
          <div
            key={action.id}
            className="flex items-center justify-between px-3 py-2.5 border rounded-lg hover:bg-muted/20 transition-colors"
          >
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium">{action.name}</div>
              <div className="text-xs text-muted-foreground">{action.description}</div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleRunAction(action.taskType)}
              disabled={isDisabled || isPending || isRunning}
              className="ml-4 h-8 px-3 flex-shrink-0"
            >
              {isRunning ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Running...
                </>
              ) : (
                <>
                  <Play className="mr-1.5 h-3.5 w-3.5" />
                  Run now
                </>
              )}
            </Button>
          </div>
        )
      })}

      {isDisabled && (
        <p className="text-xs text-muted-foreground px-3 py-2">
          {agentStatus === 'offline' && 'Agent is offline'}
          {agentStatus === 'not_installed' && 'Agent is not installed'}
          {!agentEnabled && agentStatus === 'online' && 'Agent is disabled'}
        </p>
      )}
    </div>
  )
}