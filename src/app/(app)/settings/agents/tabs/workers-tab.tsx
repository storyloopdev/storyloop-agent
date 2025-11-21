'use client'

import { useState, useTransition } from 'react'
import { Switch } from '@/components/ui/switch'
import { Loader2 } from 'lucide-react'
import { updateWorkerStateAction } from '../actions'

interface WorkersTabProps {
  workspaceId: string
  enabledWorkers: string[]
}

const WORKERS = [
  {
    value: 'ado_sync',
    name: 'Fetcher',
    description: 'Pull new work items from Azure DevOps'
  },
  {
    value: 'clarity_suggestion',
    name: 'Clarity Suggestions',
    description: 'Generate AI-powered improvement suggestions'
  },
  {
    value: 'consensus_evaluation',
    name: 'Consensus Evaluation',
    description: 'Evaluate voting patterns across reviewers'
  }
]

export function WorkersTab({ workspaceId, enabledWorkers: initialWorkers }: WorkersTabProps) {
  const [enabledWorkers, setEnabledWorkers] = useState<string[]>(initialWorkers)
  const [loadingWorker, setLoadingWorker] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  const handleWorkerToggle = async (workerValue: string, enabled: boolean) => {
    // Optimistic update
    const previousWorkers = [...enabledWorkers]
    if (enabled) {
      setEnabledWorkers([...enabledWorkers, workerValue])
    } else {
      setEnabledWorkers(enabledWorkers.filter(w => w !== workerValue))
    }

    setLoadingWorker(workerValue)

    startTransition(async () => {
      try {
        const result = await updateWorkerStateAction({
          workspaceId,
          workerType: workerValue,
          enabled,
          currentEnabledWorkers: enabledWorkers
        })

        if (result?.serverError) {
          // Revert on error
          setEnabledWorkers(previousWorkers)
          console.error('Failed to update worker state:', result.serverError)
        } else if (result?.data?.enabledWorkers) {
          // Update with server's authoritative list
          setEnabledWorkers(result.data.enabledWorkers)
        }
      } finally {
        setLoadingWorker(null)
      }
    })
  }

  return (
    <div className="space-y-2">
      {WORKERS.map((worker) => {
        const isEnabled = enabledWorkers.includes(worker.value)
        const isLoading = loadingWorker === worker.value

        return (
          <div
            key={worker.value}
            className="flex items-center justify-between px-3 py-2.5 border rounded-lg hover:bg-muted/20 transition-colors"
          >
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium">{worker.name}</div>
              <div className="text-xs text-muted-foreground">{worker.description}</div>
            </div>
            <div className="ml-4 flex items-center flex-shrink-0">
              {isLoading && (
                <Loader2 className="h-3 w-3 animate-spin mr-2 text-muted-foreground" />
              )}
              <Switch
                checked={isEnabled}
                onCheckedChange={(checked) => handleWorkerToggle(worker.value, checked)}
                disabled={isLoading}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}