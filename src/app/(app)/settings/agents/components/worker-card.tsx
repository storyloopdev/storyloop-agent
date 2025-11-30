'use client'

import { useTransition } from 'react'
import { Switch } from '@/components/switch'
import { SettingRow } from '@/components/setting-row'
import { WorkerTypeBadge } from '@/components/worker-type-badge'
import { Loader2 } from 'lucide-react'
import { cn } from '@shared/utils'
import { SegmentedControl } from '@/components/segmented-control'
import { DEFAULT_SUGGESTION_RULES, type SuggestionRuleId } from '@shared/suggestion/rules'
import {
  SCHEDULE_10_SECONDS_MS,
  SCHEDULE_30_SECONDS_MS,
  SCHEDULE_1_MINUTE_MS,
  SCHEDULE_1_HOUR_MS,
  SCHEDULE_6_HOURS_MS,
  SCHEDULE_8_HOURS_MS,
  SCHEDULE_24_HOURS_MS,
} from '@/lib/constants'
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
        'rounded-lg border transition-colors',
        isEnabled ? 'bg-card border-border' : 'bg-transparent border-border/50'
      )}
    >
      {/* Header row: Name + Description + Toggle */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="text-base font-medium">{name}</span>
            <WorkerTypeBadge type={workerType} />
          </div>
          <div className="text-sm text-muted-foreground mt-0.5">{description}</div>
        </div>
        <div className="ml-4 flex items-center flex-shrink-0">
          {isLoading && (
            <Loader2 className="h-4 w-4 animate-spin mr-2 text-muted-foreground" />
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
        <div className="px-4 pb-4 pt-2 border-t border-border/50">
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

// Fetcher schedule: how often to fetch from ADO
const FETCHER_SCHEDULE_OPTIONS = [
  { value: String(SCHEDULE_1_HOUR_MS), label: '1h' },
  { value: String(SCHEDULE_8_HOURS_MS), label: '8h' },
  { value: String(SCHEDULE_24_HOURS_MS), label: '24h' },
]

// Fetcher max items: how many items to fetch per run
const FETCHER_MAX_ITEMS_OPTIONS = [
  { value: '100', label: '100' },
  { value: '500', label: '500' },
  { value: '1000', label: '1000' },
]

const LOG_LEVEL_OPTIONS = [
  { value: 'debug', label: 'Debug' },
  { value: 'info', label: 'Info' },
  { value: 'warn', label: 'Warn' },
  { value: 'error', label: 'Error' },
]

// Logger schedule: how often to send logs to backend
const LOGGER_SCHEDULE_OPTIONS = [
  { value: String(SCHEDULE_10_SECONDS_MS), label: '10s' },
  { value: String(SCHEDULE_30_SECONDS_MS), label: '30s' },
  { value: String(SCHEDULE_1_MINUTE_MS), label: '60s' },
]

const RETENTION_OPTIONS = [
  { value: '3', label: '3d' },
  { value: '7', label: '7d' },
  { value: '14', label: '14d' },
]

// Maintain schedule: how often to run cleanup
const MAINTAIN_SCHEDULE_OPTIONS = [
  { value: String(SCHEDULE_1_HOUR_MS), label: '1h' },
  { value: String(SCHEDULE_6_HOURS_MS), label: '6h' },
  { value: String(SCHEDULE_24_HOURS_MS), label: '24h' },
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

  const handleMaxItemsChange = (value: string) => {
    startTransition(() => {
      onChange({ max_items: parseInt(value, 10) })
    })
  }

  // Default to 500 if max_items is not set
  const maxItems = settings.max_items ?? 500

  return (
    <div className="space-y-2 pt-2">
      <SettingRow
        label="Fetch interval"
        description="How often to pull work items from Azure DevOps"
        isPending={isPending}
      >
        <SegmentedControl
          options={FETCHER_SCHEDULE_OPTIONS}
          value={String(settings.schedule_interval_ms)}
          onChange={handleScheduleIntervalChange}
          disabled={isLoading || isPending}
        />
      </SettingRow>
      <SettingRow
        label="Items per fetch"
        description="Maximum work items to pull each run"
        isPending={isPending}
      >
        <SegmentedControl
          options={FETCHER_MAX_ITEMS_OPTIONS}
          value={String(maxItems)}
          onChange={handleMaxItemsChange}
          disabled={isLoading || isPending}
        />
      </SettingRow>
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
    <div className="space-y-3 pt-3">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium">Active rules</span>
        {isPending && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
      </div>
      <div className="grid gap-2">
        {DEFAULT_SUGGESTION_RULES.map((rule) => {
          const isActive = activeRules.includes(rule.id)
          return (
            <div
              key={rule.id}
              className={cn(
                'flex items-center justify-between gap-4 rounded-lg px-3 py-2.5 transition-colors',
                isActive ? 'bg-muted/60' : 'hover:bg-muted/30'
              )}
            >
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium">{rule.title}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{rule.description}</div>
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
    <div className="space-y-2 pt-2">
      <SettingRow
        label="Log level"
        description="Minimum severity to capture"
        isPending={isPending}
      >
        <SegmentedControl
          options={LOG_LEVEL_OPTIONS}
          value={settings.log_level}
          onChange={handleLogLevelChange}
          disabled={isLoading || isPending}
        />
      </SettingRow>
      <SettingRow
        label="Send interval"
        description="How often to send logs to backend"
        isPending={isPending}
      >
        <SegmentedControl
          options={LOGGER_SCHEDULE_OPTIONS}
          value={String(settings.schedule_interval_ms)}
          onChange={handleScheduleIntervalChange}
          disabled={isLoading || isPending}
        />
      </SettingRow>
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
    <div className="space-y-2 pt-2">
      <SettingRow
        label="Retention"
        description="Days to keep completed tasks and logs"
        isPending={isPending}
      >
        <SegmentedControl
          options={RETENTION_OPTIONS}
          value={String(settings.retention_days)}
          onChange={handleRetentionChange}
          disabled={isLoading || isPending}
        />
      </SettingRow>
      <SettingRow
        label="Run interval"
        description="How often to run cleanup"
        isPending={isPending}
      >
        <SegmentedControl
          options={MAINTAIN_SCHEDULE_OPTIONS}
          value={String(settings.schedule_interval_ms)}
          onChange={handleScheduleIntervalChange}
          disabled={isLoading || isPending}
        />
      </SettingRow>
    </div>
  )
}
