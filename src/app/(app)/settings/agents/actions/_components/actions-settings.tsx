'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/button'
import { Loader2, ListPlus } from 'lucide-react'
import { triggerTaskAction } from '../../actions'
import { SCHEDULED_WORKERS, type AgentTaskType } from '@/lib/db/types/agent.types'

interface ActionsSettingsProps {
  workspaceId: string
}

export function ActionsSettings({ workspaceId }: ActionsSettingsProps) {
  const [isPending, startTransition] = useTransition()
  const [runningAction, setRunningAction] = useState<string | null>(null)

  const handleRunAction = async (taskType: AgentTaskType) => {
    setRunningAction(taskType)

    startTransition(async () => {
      try {
        const result = await triggerTaskAction({
          workspaceId,
          taskType,
        })

        if (result?.serverError) {
          console.error(`Failed to trigger ${taskType}:`, result.serverError)
        }
      } finally {
        setRunningAction(null)
      }
    })
  }

  return (
    <div className="space-y-2">
      {SCHEDULED_WORKERS.map((worker) => {
        const isRunning = runningAction === worker.type

        return (
          <div
            key={worker.type}
            className="flex items-center justify-between px-3 py-2.5 border rounded-lg hover:bg-muted/20 transition-colors"
          >
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium">{worker.name}</div>
              <div className="text-sm text-muted-foreground">{worker.description}</div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleRunAction(worker.type)}
              disabled={isPending || isRunning}
              className="ml-4 h-8 px-3 flex-shrink-0"
            >
              {isRunning ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Enqueueing...
                </>
              ) : (
                <>
                  <ListPlus className="mr-1.5 h-3.5 w-3.5" />
                  Enqueue
                </>
              )}
            </Button>
          </div>
        )
      })}
    </div>
  )
}
