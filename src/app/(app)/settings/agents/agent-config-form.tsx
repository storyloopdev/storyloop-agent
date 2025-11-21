'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Loader2, Save } from 'lucide-react'
import { updateAgentConfigAction } from './actions'

interface AgentConfigFormProps {
  workspaceId: string
  currentConfig: {
    enabledTaskTypes?: string[]
    pollIntervalMs?: number
    heartbeatIntervalMs?: number
    maxConcurrentTasks?: number
  } | null
}

// Worker definitions
const WORKERS = [
  {
    value: 'ado_sync',
    label: 'Fetcher',
    description: 'Pull new work items from Azure DevOps'
  },
  {
    value: 'clarity_suggestion',
    label: 'Clarity Suggestions',
    description: 'Generate AI-powered improvement suggestions'
  },
  {
    value: 'consensus_evaluation',
    label: 'Consensus Evaluation',
    description: 'Evaluate voting patterns'
  },
]

// Speed presets
const POLL_SPEEDS = {
  fast: { label: 'Fast', value: 15000, display: '15 sec', recommended: false },
  normal: { label: 'Normal', value: 30000, display: '30 sec', recommended: true },
  slow: { label: 'Slow', value: 60000, display: '60 sec', recommended: false },
}

const HEALTH_SPEEDS = {
  fast: { label: 'Fast', value: 30000, display: '30 sec', recommended: false },
  normal: { label: 'Normal', value: 60000, display: '60 sec', recommended: true },
  slow: { label: 'Slow', value: 120000, display: '2 min', recommended: false },
}

// Helper to find closest preset from ms value
function findClosestPreset(value: number, presets: typeof POLL_SPEEDS): keyof typeof POLL_SPEEDS {
  let closest: keyof typeof POLL_SPEEDS = 'normal'
  let minDiff = Infinity

  for (const [key, preset] of Object.entries(presets)) {
    const diff = Math.abs(preset.value - value)
    if (diff < minDiff) {
      minDiff = diff
      closest = key as keyof typeof POLL_SPEEDS
    }
  }

  return closest
}

export default function AgentConfigForm({ workspaceId, currentConfig }: AgentConfigFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  // Initialize state from current config
  const [enabledWorkers, setEnabledWorkers] = useState<string[]>(
    currentConfig?.enabledTaskTypes ?? ['ado_sync', 'clarity_suggestion']
  )

  const [pollSpeed, setPollSpeed] = useState<keyof typeof POLL_SPEEDS>(
    currentConfig?.pollIntervalMs
      ? findClosestPreset(currentConfig.pollIntervalMs, POLL_SPEEDS)
      : 'normal'
  )

  const [healthSpeed, setHealthSpeed] = useState<keyof typeof HEALTH_SPEEDS>(
    currentConfig?.heartbeatIntervalMs
      ? findClosestPreset(currentConfig.heartbeatIntervalMs, HEALTH_SPEEDS)
      : 'normal'
  )

  const handleWorkerToggle = (workerValue: string, checked: boolean) => {
    if (checked) {
      setEnabledWorkers([...enabledWorkers, workerValue])
    } else {
      setEnabledWorkers(enabledWorkers.filter(w => w !== workerValue))
    }
  }

  const handleSave = async () => {
    startTransition(async () => {
      const result = await updateAgentConfigAction({
        workspaceId,
        enabledTaskTypes: enabledWorkers, // Keep backend field name
        pollIntervalMs: POLL_SPEEDS[pollSpeed].value,
        heartbeatIntervalMs: HEALTH_SPEEDS[healthSpeed].value,
        maxConcurrentTasks: 3, // Fixed default, not exposed in UI
      })

      if (result?.serverError) {
        alert(`Failed to save configuration: ${result.serverError}`)
      } else {
        router.refresh()
      }
    })
  }

  const hasChanges = () => {
    const origEnabled = currentConfig?.enabledTaskTypes ?? ['ado_sync', 'clarity_suggestion']
    const origPoll = currentConfig?.pollIntervalMs ?? 30000
    const origHealth = currentConfig?.heartbeatIntervalMs ?? 60000

    return (
      JSON.stringify(enabledWorkers.sort()) !== JSON.stringify(origEnabled.sort()) ||
      POLL_SPEEDS[pollSpeed].value !== origPoll ||
      HEALTH_SPEEDS[healthSpeed].value !== origHealth
    )
  }

  return (
    <div className="space-y-6">
      {/* Workers Section */}
      <div className="space-y-4">
        <div>
          <Label className="text-base font-medium">Workers</Label>
          <p className="text-sm text-muted-foreground mt-1">
            Enable or disable the workers this agent runs
          </p>
        </div>

        <div className="space-y-3">
          {WORKERS.map((worker) => (
            <div key={worker.value} className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex-1">
                <h4 className="text-sm font-medium">{worker.label}</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  {worker.description}
                </p>
              </div>
              <Switch
                checked={enabledWorkers.includes(worker.value)}
                onCheckedChange={(checked) => handleWorkerToggle(worker.value, checked)}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Scheduling Section */}
      <div className="space-y-4">
        <div>
          <Label className="text-base font-medium">Scheduling</Label>
          <p className="text-sm text-muted-foreground mt-1">
            Control how often workers check for new work and report health
          </p>
        </div>

        {/* Worker Poll Interval */}
        <div className="space-y-2">
          <Label className="text-sm">Worker Poll Interval</Label>
          <p className="text-xs text-muted-foreground mb-2">
            How often the agent checks for new work
          </p>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(POLL_SPEEDS).map(([key, speed]) => (
              <Button
                key={key}
                variant={pollSpeed === key ? 'default' : 'outline'}
                size="sm"
                onClick={() => setPollSpeed(key as keyof typeof POLL_SPEEDS)}
                className="flex flex-col h-auto py-3 relative"
              >
                <span className="text-xs font-medium">{speed.label}</span>
                <span className="text-xs text-muted-foreground">{speed.display}</span>
                {speed.recommended && (
                  <Badge
                    variant="secondary"
                    className="absolute -top-2 -right-2 text-[10px] px-1 py-0 h-4"
                  >
                    Recommended
                  </Badge>
                )}
              </Button>
            ))}
          </div>
        </div>

        {/* Health Check Interval */}
        <div className="space-y-2">
          <Label className="text-sm">Health Check Interval</Label>
          <p className="text-xs text-muted-foreground mb-2">
            How often the agent reports its health status
          </p>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(HEALTH_SPEEDS).map(([key, speed]) => (
              <Button
                key={key}
                variant={healthSpeed === key ? 'default' : 'outline'}
                size="sm"
                onClick={() => setHealthSpeed(key as keyof typeof HEALTH_SPEEDS)}
                className="flex flex-col h-auto py-3 relative"
              >
                <span className="text-xs font-medium">{speed.label}</span>
                <span className="text-xs text-muted-foreground">{speed.display}</span>
                {speed.recommended && (
                  <Badge
                    variant="secondary"
                    className="absolute -top-2 -right-2 text-[10px] px-1 py-0 h-4"
                  >
                    Recommended
                  </Badge>
                )}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Save Button */}
      <Button
        onClick={handleSave}
        disabled={isPending || !hasChanges()}
        className="w-full"
      >
        {isPending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Saving...
          </>
        ) : (
          <>
            <Save className="mr-2 h-4 w-4" />
            Save Changes
          </>
        )}
      </Button>
    </div>
  )
}