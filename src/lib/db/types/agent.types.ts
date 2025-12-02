// Agent Architecture Types
// These types correspond to the new agent tables in the database

import type { SuggestionRuleId } from '@shared/suggestion/rules'
import type { ExclusionConfig } from '@shared/exclusions'

export interface AgentKey {
  id: string
  workspace_id: string
  /** SHA-256 hash of full API key for O(1) indexed lookup */
  key_hash: string
  /** First 12 chars for UI display only (NOT used for authentication) */
  key_prefix: string
  name: string | null
  enabled: boolean
  expires_at: string | null
  created_at: string
  created_by: string | null
  revoked_at: string | null
  revoked_by: string | null
}

export interface AgentConfig {
  id: string
  workspace_id: string
  // Global polling/timing settings
  task_poll_interval_ms: number  // How often agent checks task queue (5m/15m/60m)
  heartbeat_interval_ms: number  // How often agent sends health signals (30s/60s/2m)
  enabled_task_types: AgentTaskType[]
  max_concurrent_tasks: number
  max_fetcher_requests_per_hour: number
  max_suggestion_requests_per_hour: number
  max_openai_tokens_per_hour: number
  // Legacy logging configuration (kept for DB column compatibility)
  log_level: 'debug' | 'info' | 'warn' | 'error'
  log_retention_days: number
  // Per-worker configuration
  worker_settings: WorkerSettings | null
  config_version: string
  updated_at: string
  updated_by: string | null
}

export type AgentSignalType =
  | 'heartbeat'
  | 'task_started'
  | 'task_completed'
  | 'task_failed'
  | 'log'
  | 'agent_starting'
  | 'agent_stopping'
  | 'config_updated'
  | 'error'

// Signal category distinguishes operational events from application logs
export type SignalCategory = 'event' | 'log'

export type SignalSeverity = 'debug' | 'info' | 'warn' | 'error'

export interface AgentSignal {
  id: string
  workspace_id: string
  agent_key_id: string
  // Category distinguishes events from logs
  category: SignalCategory | null
  signal_type: AgentSignalType
  payload: Record<string, unknown> | null
  severity: SignalSeverity | null
  message: string | null
  received_at: string
}

export type AgentTaskType =
  | 'fetcher'
  | 'suggestion'
  | 'apply'
  | 'logger'
  | 'maintain'

// Worker Registry - single source of truth for worker metadata
export type WorkerExecutionType = 'scheduled' | 'event'

export interface WorkerDefinition {
  type: AgentTaskType
  name: string
  description: string
  executionType: WorkerExecutionType
}

export const WORKER_REGISTRY: Record<AgentTaskType, WorkerDefinition> = {
  fetcher: {
    type: 'fetcher',
    name: 'Fetcher',
    description: 'Pull new work items from Azure DevOps',
    executionType: 'scheduled',
  },
  suggestion: {
    type: 'suggestion',
    name: 'Suggestions',
    description: 'Generate improvement suggestions',
    executionType: 'event',
  },
  apply: {
    type: 'apply',
    name: 'Apply',
    description: 'Apply approved suggestions to work items',
    executionType: 'event',
  },
  logger: {
    type: 'logger',
    name: 'Logger',
    description: 'Transfer agent logs to the server',
    executionType: 'scheduled',
  },
  maintain: {
    type: 'maintain',
    name: 'Maintain',
    description: 'Clean up old log files',
    executionType: 'scheduled',
  },
} as const

// Derived worker lists for different use cases
// Ordered: scheduled first (alphabetically), then event (alphabetically)
const allWorkers = Object.values(WORKER_REGISTRY)
export const SCHEDULED_WORKERS = allWorkers
  .filter(w => w.executionType === 'scheduled')
  .sort((a, b) => a.name.localeCompare(b.name))
export const EVENT_WORKERS = allWorkers
  .filter(w => w.executionType === 'event')
  .sort((a, b) => a.name.localeCompare(b.name))
export const ALL_WORKERS = [...SCHEDULED_WORKERS, ...EVENT_WORKERS]

export type AgentTaskStatus =
  | 'PENDING'
  | 'CLAIMED'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'

export interface AgentTask {
  id: string
  workspace_id: string
  agent_key_id: string | null
  task_type: AgentTaskType
  payload: Record<string, unknown> | null
  status: AgentTaskStatus
  priority: number
  scheduled_at: string
  claimed_at: string | null
  claimed_by: string | null
  started_at: string | null
  completed_at: string | null
  result: Record<string, unknown> | null
  error: string | null
  attempts: number
  max_attempts: number
  unique_key: string | null
  created_at: string
  updated_at: string
}

// Agent status for workspace display
// - not_configured: No API key exists for this workspace
// - awaiting_connection: API key exists but agent hasn't sent first heartbeat yet
// - online: Agent connected and heartbeat received within last 5 minutes
// - offline: Agent was connected but heartbeat is stale (>5 minutes)
export type AgentStatus = 'not_configured' | 'awaiting_connection' | 'online' | 'offline'

// Extended workspace type with agent fields
export interface WorkspaceWithAgent {
  id: string
  name: string
  slug: string
  agent_installed_at: string | null
  agent_version: string | null
  agent_last_heartbeat_at: string | null
  agent_status: AgentStatus
}

// Worker Settings Types - per-worker configuration

/**
 * Who disabled a worker
 * - admin: User manually disabled via UI
 * - system: Auto-disabled due to service error (401, 403, 404)
 */
export type DisabledBy = 'admin' | 'system'

/**
 * Base fields shared by all worker settings
 * Includes optional disabled reason tracking for transparency
 */
export interface BaseWorkerSettings {
  enabled: boolean
  /** Why the worker was disabled (user-friendly message) */
  disabled_reason?: string
  /** When the worker was disabled (ISO timestamp) */
  disabled_at?: string
  /** Who disabled the worker */
  disabled_by?: DisabledBy
}

export interface FetcherWorkerSettings extends BaseWorkerSettings {
  schedule_interval_ms: number  // How often fetcher creates sync tasks (1h/8h/24h)
  /** Maximum items to fetch per sync (100=small, 500=medium, 1000=large). Default: 500 */
  max_items?: number
}

export interface SuggestionWorkerSettings extends BaseWorkerSettings {
  active_rules: SuggestionRuleId[]
}

export interface ApplyWorkerSettings extends BaseWorkerSettings {
  // No additional fields
}

export interface LoggerWorkerSettings extends BaseWorkerSettings {
  log_level: 'debug' | 'info' | 'warn' | 'error'
  schedule_interval_ms: number  // How often logger sends logs to backend (10s/30s/60s)
}

export interface MaintainWorkerSettings extends BaseWorkerSettings {
  retention_days: number
  schedule_interval_ms: number  // How often maintain runs cleanup (1h/6h/24h)
}

/**
 * Filter worker settings - controls sync-time exclusions.
 *
 * Exclusions are evaluated during sync to prevent candidates from being created
 * if they match configured rules. This is provider-agnostic and uses field IDs
 * from configured review fields.
 */
export interface FilterWorkerSettings extends BaseWorkerSettings {
  /** Exclusion rules to apply during sync */
  exclusion_rules: ExclusionConfig[]
}

export interface WorkerSettings {
  fetcher: FetcherWorkerSettings
  suggestion: SuggestionWorkerSettings
  apply: ApplyWorkerSettings
  logger: LoggerWorkerSettings
  maintain: MaintainWorkerSettings
  filter: FilterWorkerSettings
}

// API Request/Response types for agent endpoints

export interface RegisterAgentRequest {
  workspace_id: string
  name?: string
  expires_in_days?: number
}

export interface RegisterAgentResponse {
  api_key: string // Only returned once!
  key_prefix: string
  agent_id: string
  install_command: string
}

export interface GetAgentConfigResponse {
  heartbeat_interval_ms: number
  task_poll_interval_ms: number  // How often agent should poll for tasks
  max_concurrent_tasks: number
  workers: WorkerSettings
  limits: {
    max_fetcher_requests_per_hour: number
    max_suggestion_requests_per_hour: number
    max_openai_tokens_per_hour: number
  }
  version: string
  version_info?: {
    recommended_version: string
    download_url: string
    checksum_sha256: string
    release_notes: string | null
    is_required: boolean
    should_update: boolean
  } | null
}

export interface SignalRequest {
  signals: Array<{
    // Category distinguishes events from logs
    category?: SignalCategory
    type: AgentSignalType
    payload?: Record<string, unknown>
    severity?: SignalSeverity
    message?: string
    timestamp?: string
  }>
}

export interface GetAgentTasksResponse {
  tasks: Array<{
    id: string
    type: AgentTaskType
    payload: Record<string, unknown>
    scheduled_at: string
    priority: number
  }>
  // Config piggyback - included when config version changes
  config?: GetAgentConfigResponse | null
}

// Request to create a task (used by worker schedulers)
export interface CreateTaskRequest {
  type: AgentTaskType
  priority?: 'low' | 'normal' | 'high'
  payload?: Record<string, unknown>
}

export interface CreateTaskResponse {
  task_id: string
  status: 'pending' | 'already_pending'
}

export interface ClaimTaskRequest {
  task_id: string
}

export interface ClaimTaskResponse {
  claimed: boolean
  task?: AgentTask
}

export interface CompleteTaskRequest {
  task_id: string
  result: Record<string, unknown>
}

export interface FailTaskRequest {
  task_id: string
  error: string
  retryable: boolean
}

// Task payloads for different task types

export interface FetcherPayload {
  sync_run_id?: string
  triggered_by?: 'manual' | 'scheduled' | 'admin'
}

export interface SuggestionPayload {
  candidate_id: string
  triggered_by?: string
}

export interface ApplyPayload {
  candidate_id: string
  check_all?: boolean
}

// Agent-to-backend mutation requests

export interface UpsertCandidatesRequest {
  candidates: Array<{
    ado_work_item_id: string
    ado_changed_date: string
    ado_created_date: string
    title?: string  // Optional for metadata-only sync
    description?: string  // Optional for metadata-only sync
    acceptance_criteria?: string  // Optional for metadata-only sync
    context: Record<string, unknown>
  }>
  sync_run_id?: string
}

export interface SubmitSuggestionReportRequest {
  candidate_id: string
  report: {
    suggestion_score: number
    issues: string[]
    suggested_improvements?: {
      title?: string
      description?: string
      acceptance_criteria?: string
    }
  }
  hash: string
  tokens_used: number
}

export interface SubmitApplyResultRequest {
  candidate_id: string
  consensus_reached: boolean
  approval_count: number
  yes_voters: string[]
  no_voters: string[]
}