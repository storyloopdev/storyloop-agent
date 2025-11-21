'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Loader2, Save } from 'lucide-react'
import { SegmentedControl } from '../components/segmented-control'
import { updateAgentConfigAction } from '../actions'

interface ConfigurationTabProps {
  workspaceId: string
  currentConfig: {
    pollIntervalMs?: number
    heartbeatIntervalMs?: number
  } | null
}

const POLL_OPTIONS = [
  { value: '15000', label: '15s', description: 'Fast polling' },
  { value: '30000', label: '30s', description: 'Normal', recommended: true },
  { value: '60000', label: '60s', description: 'Slow polling' }
]

const HEALTH_OPTIONS = [
  { value: '30000', label: '30s', description: 'Frequent' },
  { value: '60000', label: '60s', description: 'Normal', recommended: true },
  { value: '120000', label: '2m', description: 'Infrequent' }
]

export function ConfigurationTab({ workspaceId, currentConfig }: ConfigurationTabProps) {
  const [isPending, startTransition] = useTransition()

  const [pollInterval, setPollInterval] = useState(
    String(currentConfig?.pollIntervalMs ?? 30000)
  )
  const [healthInterval, setHealthInterval] = useState(
    String(currentConfig?.heartbeatIntervalMs ?? 60000)
  )

  const hasChanges = () => {
    const origPoll = String(currentConfig?.pollIntervalMs ?? 30000)
    const origHealth = String(currentConfig?.heartbeatIntervalMs ?? 60000)
    return pollInterval !== origPoll || healthInterval !== origHealth
  }

  const handleSave = async () => {
    startTransition(async () => {
      const result = await updateAgentConfigAction({
        workspaceId,
        pollIntervalMs: parseInt(pollInterval),
        heartbeatIntervalMs: parseInt(healthInterval),
        // Keep existing values for fields we're not changing
        enabledTaskTypes: undefined,
        maxConcurrentTasks: undefined
      })

      if (result?.serverError) {
        console.error('Failed to save configuration:', result.serverError)
      }
    })
  }

  return (
    <div className="space-y-3">
      {/* Poll Interval */}
      <div className="flex items-center justify-between px-3 py-2.5 border rounded-lg hover:bg-muted/20 transition-colors">
        <div className="flex-1">
          <Label className="text-sm font-medium">Poll Interval</Label>
          <p className="text-xs text-muted-foreground">How often the agent checks for new work</p>
        </div>
        <SegmentedControl
          options={POLL_OPTIONS}
          value={pollInterval}
          onChange={setPollInterval}
          disabled={isPending}
        />
      </div>

      {/* Health Check Interval */}
      <div className="flex items-center justify-between px-3 py-2.5 border rounded-lg hover:bg-muted/20 transition-colors">
        <div className="flex-1">
          <Label className="text-sm font-medium">Health Check Interval</Label>
          <p className="text-xs text-muted-foreground">How often the agent reports its health status</p>
        </div>
        <SegmentedControl
          options={HEALTH_OPTIONS}
          value={healthInterval}
          onChange={setHealthInterval}
          disabled={isPending}
        />
      </div>

      {/* Save Button */}
      {hasChanges() && (
        <div className="flex justify-end pt-2">
          <Button
            size="sm"
            onClick={handleSave}
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-3 w-3" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  )
}