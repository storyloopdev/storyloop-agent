'use client'

/**
 * ActionsSettings - Client Component
 *
 * Must be client: Uses useAction hook for imperative button click handling
 * to trigger worker tasks.
 */

import { useAction } from 'next-safe-action/hooks'
import { Button } from '@/components/button'
import { SettingsCard } from '@/app/(app)/settings/_components/settings-card'
import { SettingsRow } from '@/app/(app)/settings/_components/settings-row'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { triggerTaskAction } from '@/app/(app)/settings/agents/actions'
import { SCHEDULED_WORKERS, type AgentTaskType } from '@/lib/db/types/agent.types'

interface ActionsSettingsProps {
  workspaceId: string
}

export function ActionsSettings({ workspaceId }: ActionsSettingsProps) {
  const { execute, status } = useAction(triggerTaskAction, {
    onSuccess: ({ input }) => {
      const worker = SCHEDULED_WORKERS.find(w => w.type === input.taskType)
      toast.success(`${worker?.name ?? 'Task'} enqueued`)
    },
    onError: ({ error, input }) => {
      const worker = SCHEDULED_WORKERS.find(w => w.type === input.taskType)
      toast.error(`Failed to enqueue ${worker?.name ?? 'task'}: ${error.serverError ?? 'Unknown error'}`)
    },
  })

  const isExecuting = status === 'executing'

  const handleRunAction = (taskType: AgentTaskType) => {
    execute({ workspaceId, taskType })
  }

  return (
    <SettingsCard>
      {SCHEDULED_WORKERS.map((worker) => (
        <SettingsRow
          key={worker.type}
          label={worker.name}
          description={worker.description}
        >
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleRunAction(worker.type)}
            disabled={isExecuting}
          >
            {isExecuting ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                Enqueueing...
              </>
            ) : (
              'Enqueue'
            )}
          </Button>
        </SettingsRow>
      ))}
    </SettingsCard>
  )
}
