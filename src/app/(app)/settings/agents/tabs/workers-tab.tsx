'use client'

import { useState, useTransition } from 'react'
import { WorkerCard } from '../components/worker-card'
import { updateWorkerSettingsAction } from '../actions'
import type { WorkerSettings } from '@/lib/db/types/agent.types'

interface WorkersTabProps {
  workspaceId: string
  workerSettings: WorkerSettings
}

const WORKERS = [
  {
    type: 'fetcher' as const,
    name: 'Fetcher',
    description: 'Pull new work items from Azure DevOps',
  },
  {
    type: 'suggestion' as const,
    name: 'Suggestions',
    description: 'Generate improvement suggestions',
  },
  {
    type: 'apply' as const,
    name: 'Apply',
    description: 'Apply approved suggestions to work items',
  },
  {
    type: 'logger' as const,
    name: 'Logger',
    description: 'Transfer agent logs to the server',
  },
  {
    type: 'maintain' as const,
    name: 'Maintain',
    description: 'Clean up old log files',
  },
]

export function WorkersTab({ workspaceId, workerSettings: initialSettings }: WorkersTabProps) {
  const [settings, setSettings] = useState<WorkerSettings>(initialSettings)
  const [loadingWorker, setLoadingWorker] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  const handleWorkerToggle = async (workerType: keyof WorkerSettings, enabled: boolean) => {
    const previousSettings = { ...settings }

    // Optimistic update
    setSettings((prev) => ({
      ...prev,
      [workerType]: { ...prev[workerType], enabled },
    }))

    setLoadingWorker(workerType)

    startTransition(async () => {
      try {
        const result = await updateWorkerSettingsAction({
          workspaceId,
          workerType,
          settings: { enabled },
        })

        if (result?.serverError) {
          // Revert on error
          setSettings(previousSettings)
          console.error('Failed to update worker state:', result.serverError)
        } else if (result?.data?.workerSettings) {
          // Update with server's authoritative settings
          setSettings(result.data.workerSettings)
        }
      } finally {
        setLoadingWorker(null)
      }
    })
  }

  const handleSettingsChange = async <T extends keyof WorkerSettings>(
    workerType: T,
    workerSettings: Partial<WorkerSettings[T]>
  ) => {
    const previousSettings = { ...settings }

    // Optimistic update
    setSettings((prev) => ({
      ...prev,
      [workerType]: { ...prev[workerType], ...workerSettings },
    }))

    setLoadingWorker(workerType)

    startTransition(async () => {
      try {
        const result = await updateWorkerSettingsAction({
          workspaceId,
          workerType,
          settings: workerSettings,
        })

        if (result?.serverError) {
          // Revert on error
          setSettings(previousSettings)
          console.error('Failed to update worker settings:', result.serverError)
        } else if (result?.data?.workerSettings) {
          // Update with server's authoritative settings
          setSettings(result.data.workerSettings)
        }
      } finally {
        setLoadingWorker(null)
      }
    })
  }

  return (
    <div className="space-y-2">
      {WORKERS.map((worker) => (
        <WorkerCard
          key={worker.type}
          type={worker.type}
          name={worker.name}
          description={worker.description}
          settings={settings[worker.type]}
          isLoading={loadingWorker === worker.type}
          onToggle={(enabled) => handleWorkerToggle(worker.type, enabled)}
          onSettingsChange={(workerSettings) =>
            handleSettingsChange(worker.type, workerSettings)
          }
        />
      ))}
    </div>
  )
}
