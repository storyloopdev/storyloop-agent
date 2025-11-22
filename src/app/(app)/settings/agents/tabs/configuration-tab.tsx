'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/button'
import { Label } from '@/components/label'
import { Loader2, Save } from 'lucide-react'
import { SegmentedControl } from '../segmented-control'
import { updateAgentConfigAction } from '../actions'

interface ConfigurationTabProps {
  workspaceId: string
  currentConfig: {
    pollIntervalMs?: number
    heartbeatIntervalMs?: number
    logLevel?: 'debug' | 'info' | 'warn' | 'error'
    logRetentionDays?: number
    logCleanupIntervalMs?: number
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

const LOG_LEVEL_OPTIONS = [
  { value: 'debug', label: 'Debug', description: 'All logs' },
  { value: 'info', label: 'Info', description: 'Normal', recommended: true },
  { value: 'warn', label: 'Warn', description: 'Warnings only' },
  { value: 'error', label: 'Error', description: 'Errors only' }
]

const LOG_RETENTION_OPTIONS = [
  { value: '3', label: '3 days', description: 'Short' },
  { value: '7', label: '7 days', description: 'Normal', recommended: true },
  { value: '14', label: '14 days', description: 'Long' },
  { value: '30', label: '30 days', description: 'Maximum' }
]

const LOG_CLEANUP_OPTIONS = [
  { value: '3600000', label: '1 hour', description: 'Frequent', recommended: true },
  { value: '21600000', label: '6 hours', description: 'Normal' },
  { value: '43200000', label: '12 hours', description: 'Infrequent' },
  { value: '86400000', label: '24 hours', description: 'Daily' }
]

export function ConfigurationTab({ workspaceId, currentConfig }: ConfigurationTabProps) {
  const [isPending, startTransition] = useTransition()

  const [pollInterval, setPollInterval] = useState(
    String(currentConfig?.pollIntervalMs ?? 30000)
  )
  const [healthInterval, setHealthInterval] = useState(
    String(currentConfig?.heartbeatIntervalMs ?? 60000)
  )
  const [logLevel, setLogLevel] = useState(
    currentConfig?.logLevel ?? 'info'
  )
  const [logRetentionDays, setLogRetentionDays] = useState(
    String(currentConfig?.logRetentionDays ?? 7)
  )
  const [logCleanupInterval, setLogCleanupInterval] = useState(
    String(currentConfig?.logCleanupIntervalMs ?? 3600000)
  )

  const hasChanges = () => {
    const origPoll = String(currentConfig?.pollIntervalMs ?? 30000)
    const origHealth = String(currentConfig?.heartbeatIntervalMs ?? 60000)
    const origLogLevel = currentConfig?.logLevel ?? 'info'
    const origRetention = String(currentConfig?.logRetentionDays ?? 7)
    const origCleanup = String(currentConfig?.logCleanupIntervalMs ?? 3600000)

    return pollInterval !== origPoll ||
           healthInterval !== origHealth ||
           logLevel !== origLogLevel ||
           logRetentionDays !== origRetention ||
           logCleanupInterval !== origCleanup
  }

  const handleSave = async () => {
    startTransition(async () => {
      const result = await updateAgentConfigAction({
        workspaceId,
        pollIntervalMs: parseInt(pollInterval),
        heartbeatIntervalMs: parseInt(healthInterval),
        logLevel: logLevel as 'debug' | 'info' | 'warn' | 'error',
        logRetentionDays: parseInt(logRetentionDays),
        logCleanupIntervalMs: parseInt(logCleanupInterval),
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
    <div className="space-y-2">
      {/* Poll Interval */}
      <div className="flex items-center justify-between px-3 py-2 border rounded-lg hover:bg-muted/20 transition-colors min-h-[60px]">
        <div className="flex-1">
          <Label className="text-sm font-medium">Poll Interval</Label>
          <p className="text-sm text-muted-foreground">How often the agent checks for new work</p>
        </div>
        <SegmentedControl
          options={POLL_OPTIONS}
          value={pollInterval}
          onChange={setPollInterval}
          disabled={isPending}
        />
      </div>

      {/* Health Check Interval */}
      <div className="flex items-center justify-between px-3 py-2 border rounded-lg hover:bg-muted/20 transition-colors min-h-[60px]">
        <div className="flex-1">
          <Label className="text-sm font-medium">Health Check Interval</Label>
          <p className="text-sm text-muted-foreground">How often the agent reports its health status</p>
        </div>
        <SegmentedControl
          options={HEALTH_OPTIONS}
          value={healthInterval}
          onChange={setHealthInterval}
          disabled={isPending}
        />
      </div>

      {/* Logging Configuration Divider */}
      <div className="pt-4 pb-2">
        <h3 className="text-sm font-semibold text-muted-foreground">Logging Configuration</h3>
      </div>

      {/* Log Level */}
      <div className="flex items-center justify-between px-3 py-2 border rounded-lg hover:bg-muted/20 transition-colors min-h-[60px]">
        <div className="flex-1">
          <Label className="text-sm font-medium">Log Level</Label>
          <p className="text-sm text-muted-foreground">Minimum severity of logs to capture</p>
        </div>
        <SegmentedControl
          options={LOG_LEVEL_OPTIONS}
          value={logLevel}
          onChange={(value) => setLogLevel(value as 'debug' | 'info' | 'warn' | 'error')}
          disabled={isPending}
        />
      </div>

      {/* Log Retention */}
      <div className="flex items-center justify-between px-3 py-2 border rounded-lg hover:bg-muted/20 transition-colors min-h-[60px]">
        <div className="flex-1">
          <Label className="text-sm font-medium">Log Retention</Label>
          <p className="text-sm text-muted-foreground">How long to keep logs before automatic deletion</p>
        </div>
        <SegmentedControl
          options={LOG_RETENTION_OPTIONS}
          value={logRetentionDays}
          onChange={setLogRetentionDays}
          disabled={isPending}
        />
      </div>

      {/* Log Cleanup Interval */}
      <div className="flex items-center justify-between px-3 py-2 border rounded-lg hover:bg-muted/20 transition-colors min-h-[60px]">
        <div className="flex-1">
          <Label className="text-sm font-medium">Cleanup Interval</Label>
          <p className="text-sm text-muted-foreground">How often to run automatic log cleanup</p>
        </div>
        <SegmentedControl
          options={LOG_CLEANUP_OPTIONS}
          value={logCleanupInterval}
          onChange={setLogCleanupInterval}
          disabled={isPending}
        />
      </div>

      {/* Save Button - Always visible, disabled when no changes */}
      <div className="flex justify-end pt-2">
        <Button
          size="sm"
          onClick={handleSave}
          disabled={isPending || !hasChanges()}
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
    </div>
  )
}