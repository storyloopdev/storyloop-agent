// Agent Architecture Types
// These types correspond to the new agent tables in the database

export interface AgentKey {
  id: string
  workspace_id: string
  key_hash: string
  key_prefix: string
  name: string | null
  enabled: boolean
  last_used_at: string | null
  expires_at: string | null
  created_at: string
  created_by: string | null
  revoked_at: string | null
  revoked_by: string | null
}

export interface AgentConfig {
  id: string
  workspace_id: string
  poll_interval_ms: number
  heartbeat_interval_ms: number
  enabled_task_types: AgentTaskType[]
  max_concurrent_tasks: number
  max_ado_syncs_per_hour: number
  max_clarity_requests_per_hour: number
  max_openai_tokens_per_hour: number
  // Logging configuration
  log_level: 'debug' | 'info' | 'warn' | 'error'
  log_retention_days: number
  log_cleanup_interval_ms: number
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

export type SignalSeverity = 'debug' | 'info' | 'warn' | 'error'

export interface AgentSignal {
  id: string
  workspace_id: string
  agent_key_id: string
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
export type AgentStatus = 'not_installed' | 'online' | 'offline' | 'warning'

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

export interface AuthAgentRequest {
  api_key: string
}

export interface AuthAgentResponse {
  workspace_id: string
  workspace_name: string
  agent_id: string
  enabled: boolean
  config_version: string
}

export interface GetAgentConfigResponse {
  poll_interval_ms: number
  heartbeat_interval_ms: number
  enabled_task_types: AgentTaskType[]
  max_concurrent_tasks: number
  limits: {
    max_ado_syncs_per_hour: number
    max_clarity_requests_per_hour: number
    max_openai_tokens_per_hour: number
  }
  // Logging configuration
  log_level: 'debug' | 'info' | 'warn' | 'error'
  log_retention_days: number
  log_cleanup_interval_ms: number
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

export interface AdoSyncPayload {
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

export interface SubmitClarityReportRequest {
  candidate_id: string
  report: {
    clarity_score: number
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

export interface SubmitConsensusResultRequest {
  candidate_id: string
  consensus_reached: boolean
  approval_count: number
  yes_voters: string[]
  no_voters: string[]
}