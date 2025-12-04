'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { Switch } from '@/components/switch'
import { SegmentedControl } from '@/components/segmented-control'
import { SettingsCard } from '@/app/(app)/settings/_components/settings-card'
import { SettingsRow } from '@/app/(app)/settings/_components/settings-row'
import { updateAgentConfigAction, toggleAgentAction } from '../../actions'

interface ConfigurationSettingsProps {
  workspaceId: string
  currentConfig: {
    heartbeatIntervalMs?: number
    taskPollIntervalMs?: number
    maxConcurrentTasks?: number
  } | null
  agentEnabled: boolean
}

const HEALTH_OPTIONS = [
  { value: '30000', label: '30s' },
  { value: '60000', label: '60s' },
  { value: '120000', label: '2m' },
]

const TASK_POLL_OPTIONS = [
  { value: '300000', label: '5m' },
  { value: '900000', label: '15m' },
  { value: '3600000', label: '60m' },
]

const CONCURRENCY_OPTIONS = [
  { value: '1', label: '1' },
  { value: '3', label: '3' },
  { value: '5', label: '5' },
]

export function ConfigurationSettings({
  workspaceId,
  currentConfig,
  agentEnabled: initialEnabled,
}: ConfigurationSettingsProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [isTogglingEnabled, startToggleTransition] = useTransition()
  const [isUpdatingTaskPoll, startTaskPollTransition] = useTransition()
  const [isUpdatingConcurrency, startConcurrencyTransition] = useTransition()

  const [healthInterval, setHealthInterval] = useState(
    String(currentConfig?.heartbeatIntervalMs ?? 60000)
  )
  const [taskPollInterval, setTaskPollInterval] = useState(
    String(currentConfig?.taskPollIntervalMs ?? 900000)
  )
  const [maxConcurrent, setMaxConcurrent] = useState(
    String(currentConfig?.maxConcurrentTasks ?? 3)
  )
  const [enabled, setEnabled] = useState(initialEnabled)

  const handleHealthIntervalChange = (newValue: string) => {
    const previousValue = healthInterval
    setHealthInterval(newValue)

    startTransition(async () => {
      const result = await updateAgentConfigAction({
        workspaceId,
        heartbeatIntervalMs: parseInt(newValue),
      })

      if (result?.serverError) {
        setHealthInterval(previousValue)
        console.error('Failed to save configuration:', result.serverError)
      }
    })
  }

  const handleTaskPollIntervalChange = (newValue: string) => {
    const previousValue = taskPollInterval
    setTaskPollInterval(newValue)

    startTaskPollTransition(async () => {
      const result = await updateAgentConfigAction({
        workspaceId,
        taskPollIntervalMs: parseInt(newValue),
      })

      if (result?.serverError) {
        setTaskPollInterval(previousValue)
        console.error('Failed to save configuration:', result.serverError)
      }
    })
  }

  const handleConcurrencyChange = (newValue: string) => {
    const previousValue = maxConcurrent
    setMaxConcurrent(newValue)

    startConcurrencyTransition(async () => {
      const result = await updateAgentConfigAction({
        workspaceId,
        maxConcurrentTasks: parseInt(newValue),
      })

      if (result?.serverError) {
        setMaxConcurrent(previousValue)
        console.error('Failed to save configuration:', result.serverError)
      }
    })
  }

  const handleEnabledToggle = (newEnabled: boolean) => {
    const previousValue = enabled
    setEnabled(newEnabled)

    startToggleTransition(async () => {
      const result = await toggleAgentAction({
        workspaceId,
        enabled: newEnabled,
      })

      if (result?.serverError) {
        setEnabled(previousValue)
        console.error('Failed to toggle agent:', result.serverError)
      } else {
        router.refresh()
      }
    })
  }

  return (
    <SettingsCard>
      <SettingsRow
        label="Agent enabled"
        description="Allow the agent to process background tasks"
      >
        <div className="flex items-center gap-2">
          <Switch
            checked={enabled}
            onCheckedChange={handleEnabledToggle}
            disabled={isTogglingEnabled}
          />
          {isTogglingEnabled && (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          )}
        </div>
      </SettingsRow>

      <SettingsRow
        label="Health check interval"
        description="How often the agent reports its health status"
      >
        <div className="flex items-center gap-2">
          <SegmentedControl
            options={HEALTH_OPTIONS}
            value={healthInterval}
            onChange={handleHealthIntervalChange}
            disabled={isPending}
          />
          {isPending && (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          )}
        </div>
      </SettingsRow>

      <SettingsRow
        label="Task poll interval"
        description="How often the agent checks for new tasks"
      >
        <div className="flex items-center gap-2">
          <SegmentedControl
            options={TASK_POLL_OPTIONS}
            value={taskPollInterval}
            onChange={handleTaskPollIntervalChange}
            disabled={isUpdatingTaskPoll}
          />
          {isUpdatingTaskPoll && (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          )}
        </div>
      </SettingsRow>

      <SettingsRow
        label="Max concurrent tasks"
        description="Maximum number of tasks running simultaneously"
      >
        <div className="flex items-center gap-2">
          <SegmentedControl
            options={CONCURRENCY_OPTIONS}
            value={maxConcurrent}
            onChange={handleConcurrencyChange}
            disabled={isUpdatingConcurrency}
          />
          {isUpdatingConcurrency && (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          )}
        </div>
      </SettingsRow>
    </SettingsCard>
  )
}
