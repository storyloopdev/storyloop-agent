'use client'

import { useState, useTransition } from 'react'
import { WorkerCard } from '../_components/worker-card'
import { updateWorkerSettingsAction } from '../actions'
import { ALL_WORKERS, type WorkerSettings, type AgentTaskType } from '@/lib/db/types/agent.types'

interface WorkersTabProps {
  workspaceId: string
  workerSettings: WorkerSettings
}

export function WorkersTab({ workspaceId, workerSettings: initialSettings }: WorkersTabProps) {
  const [settings, setSettings] = useState<WorkerSettings>(initialSettings)
  const [loadingWorker, setLoadingWorker] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  const handleWorkerToggle = async (workerType: AgentTaskType, enabled: boolean) => {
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

  const handleSettingsChange = async <T extends AgentTaskType>(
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
      {ALL_WORKERS.map((worker) => (
        <WorkerCard
          key={worker.type}
          type={worker.type}
          name={worker.name}
          description={worker.description}
          workerType={worker.executionType}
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
