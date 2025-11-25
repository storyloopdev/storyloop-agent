'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Label } from '@/components/label'
import { Switch } from '@/components/switch'
import { Loader2 } from 'lucide-react'
import { SegmentedControl } from '../segmented-control'
import { updateAgentConfigAction, toggleAgentAction } from '../actions'

interface ConfigurationTabProps {
  workspaceId: string
  currentConfig: {
    heartbeatIntervalMs?: number
  } | null
  agentEnabled: boolean
}

const HEALTH_OPTIONS = [
  { value: '30000', label: '30s', description: 'Frequent' },
  { value: '60000', label: '60s', description: 'Normal', recommended: true },
  { value: '120000', label: '2m', description: 'Infrequent' }
]

export function ConfigurationTab({ workspaceId, currentConfig, agentEnabled: initialEnabled }: ConfigurationTabProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [isTogglingEnabled, startToggleTransition] = useTransition()

  const [healthInterval, setHealthInterval] = useState(
    String(currentConfig?.heartbeatIntervalMs ?? 60000)
  )
  const [enabled, setEnabled] = useState(initialEnabled)

  const handleHealthIntervalChange = (newValue: string) => {
    const previousValue = healthInterval

    // 1. Optimistic update
    setHealthInterval(newValue)

    // 2. Async save
    startTransition(async () => {
      const result = await updateAgentConfigAction({
        workspaceId,
        heartbeatIntervalMs: parseInt(newValue),
      })

      // 3. Error recovery
      if (result?.serverError) {
        setHealthInterval(previousValue)
        console.error('Failed to save configuration:', result.serverError)
      }
    })
  }

  const handleEnabledToggle = (newEnabled: boolean) => {
    const previousValue = enabled

    // 1. Optimistic update
    setEnabled(newEnabled)

    // 2. Async save
    startToggleTransition(async () => {
      const result = await toggleAgentAction({
        workspaceId,
        enabled: newEnabled,
      })

      // 3. Error recovery
      if (result?.serverError) {
        setEnabled(previousValue)
        console.error('Failed to toggle agent:', result.serverError)
      } else {
        // Refresh to update status
        router.refresh()
      }
    })
  }

  return (
    <div className="space-y-2">
      {/* Agent Enabled Toggle */}
      <div className="flex items-center justify-between px-3 py-2 border rounded-lg hover:bg-muted/20 transition-colors min-h-[60px]">
        <div className="flex-1">
          <Label className="text-sm font-medium">Agent Enabled</Label>
          <p className="text-sm text-muted-foreground">Allow the agent to process background tasks</p>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            checked={enabled}
            onCheckedChange={handleEnabledToggle}
            disabled={isTogglingEnabled}
          />
          {isTogglingEnabled && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        </div>
      </div>

      {/* Health Check Interval */}
      <div className="flex items-center justify-between px-3 py-2 border rounded-lg hover:bg-muted/20 transition-colors min-h-[60px]">
        <div className="flex-1">
          <Label className="text-sm font-medium">Health Check Interval</Label>
          <p className="text-sm text-muted-foreground">How often the agent reports its health status</p>
        </div>
        <div className="flex items-center gap-2">
          <SegmentedControl
            options={HEALTH_OPTIONS}
            value={healthInterval}
            onChange={handleHealthIntervalChange}
            disabled={isPending}
          />
          {isPending && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        </div>
      </div>
    </div>
  )
}
