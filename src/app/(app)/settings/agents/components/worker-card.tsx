'use client'

import { useTransition } from 'react'
import { Switch } from '@/components/switch'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { SegmentedControl } from '../segmented-control'
import { DEFAULT_SUGGESTION_RULES, type SuggestionRuleId } from '@shared/suggestion/rules'
import type {
  FetcherWorkerSettings,
  SuggestionWorkerSettings,
  ApplyWorkerSettings,
  LoggerWorkerSettings,
  MaintainWorkerSettings,
} from '@/lib/db/types/agent.types'

type WorkerType = 'fetcher' | 'suggestion' | 'apply' | 'logger' | 'maintain'

type WorkerSettingsMap = {
  fetcher: FetcherWorkerSettings
  suggestion: SuggestionWorkerSettings
  apply: ApplyWorkerSettings
  logger: LoggerWorkerSettings
  maintain: MaintainWorkerSettings
}

// Workers that have configurable inline settings
const WORKERS_WITH_SETTINGS = new Set<WorkerType>(['fetcher', 'suggestion', 'logger', 'maintain'])

interface WorkerCardProps<T extends WorkerType> {
  type: T
  name: string
  description: string
  workerType: 'scheduled' | 'event'
  settings: WorkerSettingsMap[T]
  isLoading: boolean
  onToggle: (enabled: boolean) => void
  onSettingsChange: (settings: Partial<WorkerSettingsMap[T]>) => void
}

export function WorkerCard<T extends WorkerType>({
  type,
  name,
  description,
  workerType,
  settings,
  isLoading,
  onToggle,
  onSettingsChange,
}: WorkerCardProps<T>) {
  const isEnabled = settings.enabled
  const hasSettings = WORKERS_WITH_SETTINGS.has(type)

  return (
    <div
      className={cn(
        'border rounded-lg transition-colors',
        isEnabled ? 'bg-muted/10' : 'bg-transparent'
      )}
    >
      {/* Header row: Name + Description + Toggle */}
      <div className="flex items-center justify-between px-3 py-2.5">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">{name}</span>
            <span className="bg-muted text-muted-foreground text-xs px-1.5 py-0.5 rounded">
              {workerType}
            </span>
          </div>
          <div className="text-sm text-muted-foreground">{description}</div>
        </div>
        <div className="ml-4 flex items-center flex-shrink-0">
          {isLoading && (
            <Loader2 className="h-3 w-3 animate-spin mr-2 text-muted-foreground" />
          )}
          <Switch
            checked={isEnabled}
            onCheckedChange={onToggle}
            disabled={isLoading}
          />
        </div>
      </div>

      {/* Settings row: Always visible when enabled */}
      {isEnabled && hasSettings && (
        <div className="px-3 pb-3 pt-1 border-t">
          <WorkerInlineSettings
            type={type}
            settings={settings}
            onSettingsChange={onSettingsChange}
            isLoading={isLoading}
          />
        </div>
      )}
    </div>
  )
}

// Fetcher schedule: how often to sync from ADO
const FETCHER_SCHEDULE_OPTIONS = [
  { value: '3600000', label: '1h' },
  { value: '28800000', label: '8h' },
  { value: '86400000', label: '24h' },
]

const LOG_LEVEL_OPTIONS = [
  { value: 'debug', label: 'Debug' },
  { value: 'info', label: 'Info' },
  { value: 'warn', label: 'Warn' },
  { value: 'error', label: 'Error' },
]

// Logger schedule: how often to send logs to backend
const LOGGER_SCHEDULE_OPTIONS = [
  { value: '10000', label: '10s' },
  { value: '30000', label: '30s' },
  { value: '60000', label: '60s' },
]

const RETENTION_OPTIONS = [
  { value: '3', label: '3d' },
  { value: '7', label: '7d' },
  { value: '14', label: '14d' },
]

// Maintain schedule: how often to run cleanup
const MAINTAIN_SCHEDULE_OPTIONS = [
  { value: '3600000', label: '1h' },
  { value: '21600000', label: '6h' },
  { value: '86400000', label: '24h' },
]

interface WorkerInlineSettingsProps<T extends WorkerType> {
  type: T
  settings: WorkerSettingsMap[T]
  onSettingsChange: (settings: Partial<WorkerSettingsMap[T]>) => void
  isLoading: boolean
}

function WorkerInlineSettings<T extends WorkerType>({
  type,
  settings,
  onSettingsChange,
  isLoading,
}: WorkerInlineSettingsProps<T>) {
  switch (type) {
    case 'fetcher':
      return (
        <FetcherInlineSettings
          settings={settings as FetcherWorkerSettings}
          onChange={onSettingsChange as (s: Partial<FetcherWorkerSettings>) => void}
          isLoading={isLoading}
        />
      )
    case 'suggestion':
      return (
        <SuggestionInlineSettings
          settings={settings as SuggestionWorkerSettings}
          onChange={onSettingsChange as (s: Partial<SuggestionWorkerSettings>) => void}
          isLoading={isLoading}
        />
      )
    case 'logger':
      return (
        <LoggerInlineSettings
          settings={settings as LoggerWorkerSettings}
          onChange={onSettingsChange as (s: Partial<LoggerWorkerSettings>) => void}
          isLoading={isLoading}
        />
      )
    case 'maintain':
      return (
        <MaintainInlineSettings
          settings={settings as MaintainWorkerSettings}
          onChange={onSettingsChange as (s: Partial<MaintainWorkerSettings>) => void}
          isLoading={isLoading}
        />
      )
    default:
      return null
  }
}

interface FetcherInlineSettingsProps {
  settings: FetcherWorkerSettings
  onChange: (settings: Partial<FetcherWorkerSettings>) => void
  isLoading: boolean
}

function FetcherInlineSettings({ settings, onChange, isLoading }: FetcherInlineSettingsProps) {
  const [isPending, startTransition] = useTransition()

  const handleScheduleIntervalChange = (value: string) => {
    startTransition(() => {
      onChange({ schedule_interval_ms: parseInt(value, 10) })
    })
  }

  return (
    <div className="flex items-center gap-3 pt-2">
      <span className="text-xs text-muted-foreground">Sync:</span>
      <SegmentedControl
        options={FETCHER_SCHEDULE_OPTIONS}
        value={String(settings.schedule_interval_ms)}
        onChange={handleScheduleIntervalChange}
        disabled={isLoading || isPending}
      />
      {isPending && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
    </div>
  )
}

interface SuggestionInlineSettingsProps {
  settings: SuggestionWorkerSettings
  onChange: (settings: Partial<SuggestionWorkerSettings>) => void
  isLoading: boolean
}

function SuggestionInlineSettings({ settings, onChange, isLoading }: SuggestionInlineSettingsProps) {
  const [isPending, startTransition] = useTransition()

  const handleRuleToggle = (ruleId: SuggestionRuleId, enabled: boolean) => {
    startTransition(() => {
      const currentRules = settings.active_rules || []
      const newRules = enabled
        ? [...currentRules, ruleId]
        : currentRules.filter((id) => id !== ruleId)
      onChange({ active_rules: newRules })
    })
  }

  const activeRules = settings.active_rules || []

  return (
    <div className="space-y-2 pt-2">
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">Active rules:</span>
        {isPending && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
      </div>
      <div className="grid gap-1.5">
        {DEFAULT_SUGGESTION_RULES.map((rule) => {
          const isActive = activeRules.includes(rule.id)
          return (
            <div
              key={rule.id}
              className={cn(
                'flex items-center justify-between gap-3 rounded-md border px-2.5 py-1.5 transition-colors',
                isActive ? 'bg-muted/50 border-muted-foreground/20' : 'border-transparent'
              )}
            >
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium">{rule.title}</div>
                <div className="text-xs text-muted-foreground">{rule.description}</div>
              </div>
              <Switch
                checked={isActive}
                onCheckedChange={(enabled) => handleRuleToggle(rule.id, enabled)}
                disabled={isLoading || isPending}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}

interface LoggerInlineSettingsProps {
  settings: LoggerWorkerSettings
  onChange: (settings: Partial<LoggerWorkerSettings>) => void
  isLoading: boolean
}

function LoggerInlineSettings({ settings, onChange, isLoading }: LoggerInlineSettingsProps) {
  const [isPending, startTransition] = useTransition()

  const handleLogLevelChange = (value: string) => {
    startTransition(() => {
      onChange({ log_level: value as 'debug' | 'info' | 'warn' | 'error' })
    })
  }

  const handleScheduleIntervalChange = (value: string) => {
    startTransition(() => {
      onChange({ schedule_interval_ms: parseInt(value, 10) })
    })
  }

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2">
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted-foreground">Level:</span>
        <SegmentedControl
          options={LOG_LEVEL_OPTIONS}
          value={settings.log_level}
          onChange={handleLogLevelChange}
          disabled={isLoading || isPending}
        />
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted-foreground">Send:</span>
        <SegmentedControl
          options={LOGGER_SCHEDULE_OPTIONS}
          value={String(settings.schedule_interval_ms)}
          onChange={handleScheduleIntervalChange}
          disabled={isLoading || isPending}
        />
      </div>
      {isPending && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
    </div>
  )
}

interface MaintainInlineSettingsProps {
  settings: MaintainWorkerSettings
  onChange: (settings: Partial<MaintainWorkerSettings>) => void
  isLoading: boolean
}

function MaintainInlineSettings({ settings, onChange, isLoading }: MaintainInlineSettingsProps) {
  const [isPending, startTransition] = useTransition()

  const handleRetentionChange = (value: string) => {
    startTransition(() => {
      onChange({ retention_days: parseInt(value, 10) })
    })
  }

  const handleScheduleIntervalChange = (value: string) => {
    startTransition(() => {
      onChange({ schedule_interval_ms: parseInt(value, 10) })
    })
  }

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2">
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted-foreground">Keep:</span>
        <SegmentedControl
          options={RETENTION_OPTIONS}
          value={String(settings.retention_days)}
          onChange={handleRetentionChange}
          disabled={isLoading || isPending}
        />
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted-foreground">Run:</span>
        <SegmentedControl
          options={MAINTAIN_SCHEDULE_OPTIONS}
          value={String(settings.schedule_interval_ms)}
          onChange={handleScheduleIntervalChange}
          disabled={isLoading || isPending}
        />
      </div>
      {isPending && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
    </div>
  )
}
