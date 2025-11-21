'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Slider } from '@/components/ui/slider'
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

const TASK_TYPES = [
  { value: 'ado_sync', label: 'Azure DevOps Sync', description: 'Synchronize work items from Azure DevOps' },
  { value: 'clarity_suggestion', label: 'Clarity Suggestions', description: 'Generate AI-powered improvement suggestions' },
  { value: 'consensus_evaluation', label: 'Consensus Evaluation', description: 'Evaluate voting consensus on suggestions' },
]

// Default config values
const DEFAULT_CONFIG = {
  enabledTaskTypes: ['ado_sync', 'clarity_suggestion'],
  pollIntervalMs: 30000,
  heartbeatIntervalMs: 60000,
  maxConcurrentTasks: 3,
}

export default function AgentConfigForm({ workspaceId, currentConfig }: AgentConfigFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  // Use defaults if config is null or missing values
  const config = {
    enabledTaskTypes: currentConfig?.enabledTaskTypes ?? DEFAULT_CONFIG.enabledTaskTypes,
    pollIntervalMs: currentConfig?.pollIntervalMs ?? DEFAULT_CONFIG.pollIntervalMs,
    heartbeatIntervalMs: currentConfig?.heartbeatIntervalMs ?? DEFAULT_CONFIG.heartbeatIntervalMs,
    maxConcurrentTasks: currentConfig?.maxConcurrentTasks ?? DEFAULT_CONFIG.maxConcurrentTasks,
  }

  const [enabledTaskTypes, setEnabledTaskTypes] = useState<string[]>(config.enabledTaskTypes)
  const [pollIntervalMs, setPollIntervalMs] = useState(config.pollIntervalMs)
  const [heartbeatIntervalMs, setHeartbeatIntervalMs] = useState(config.heartbeatIntervalMs)
  const [maxConcurrentTasks, setMaxConcurrentTasks] = useState(config.maxConcurrentTasks)

  const handleTaskTypeToggle = (taskType: string, checked: boolean) => {
    if (checked) {
      setEnabledTaskTypes([...enabledTaskTypes, taskType])
    } else {
      setEnabledTaskTypes(enabledTaskTypes.filter(t => t !== taskType))
    }
  }

  const handleSave = async () => {
    startTransition(async () => {
      const result = await updateAgentConfigAction({
        workspaceId,
        enabledTaskTypes,
        pollIntervalMs,
        heartbeatIntervalMs,
        maxConcurrentTasks,
      })

      if (result?.serverError) {
        alert(`Failed to save configuration: ${result.serverError}`)
      }
    })
  }

  const hasChanges = () => {
    return (
      JSON.stringify(enabledTaskTypes.sort()) !== JSON.stringify(config.enabledTaskTypes.sort()) ||
      pollIntervalMs !== config.pollIntervalMs ||
      heartbeatIntervalMs !== config.heartbeatIntervalMs ||
      maxConcurrentTasks !== config.maxConcurrentTasks
    )
  }

  return (
    <div className="space-y-6">
      {/* Task Types */}
      <div className="space-y-4">
        <Label>Enabled Task Types</Label>
        <div className="space-y-3">
          {TASK_TYPES.map((taskType) => (
            <div key={taskType.value} className="flex items-start space-x-3">
              <Checkbox
                id={taskType.value}
                checked={enabledTaskTypes.includes(taskType.value)}
                onCheckedChange={(checked) => handleTaskTypeToggle(taskType.value, checked as boolean)}
              />
              <div className="space-y-1">
                <Label
                  htmlFor={taskType.value}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  {taskType.label}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {taskType.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Polling Intervals */}
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="poll-interval">
            Task Poll Interval: {pollIntervalMs / 1000} seconds
          </Label>
          <Slider
            id="poll-interval"
            min={5000}
            max={120000}
            step={5000}
            value={[pollIntervalMs]}
            onValueChange={(value) => setPollIntervalMs(value[0])}
            className="w-full"
          />
          <p className="text-xs text-muted-foreground">
            How often the agent checks for new tasks (5-120 seconds)
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="heartbeat-interval">
            Heartbeat Interval: {heartbeatIntervalMs / 1000} seconds
          </Label>
          <Slider
            id="heartbeat-interval"
            min={30000}
            max={300000}
            step={10000}
            value={[heartbeatIntervalMs]}
            onValueChange={(value) => setHeartbeatIntervalMs(value[0])}
            className="w-full"
          />
          <p className="text-xs text-muted-foreground">
            How often the agent sends a heartbeat signal (30-300 seconds)
          </p>
        </div>
      </div>

      {/* Concurrency */}
      <div className="space-y-2">
        <Label htmlFor="max-concurrent">
          Max Concurrent Tasks
        </Label>
        <Input
          id="max-concurrent"
          type="number"
          min="1"
          max="10"
          value={maxConcurrentTasks}
          onChange={(e) => setMaxConcurrentTasks(parseInt(e.target.value, 10))}
          className="w-32"
        />
        <p className="text-xs text-muted-foreground">
          Maximum number of tasks to process in parallel (1-10)
        </p>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={isPending || !hasChanges()}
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
    </div>
  )
}