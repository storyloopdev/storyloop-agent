// Note: All agent queries use admin client since agent tables don't have user-facing RLS policies
import { createSupabaseAdminClient } from '@/lib/db/supabase'
import type {
  AgentSignal,
  AgentSignalType,
  SignalCategory,
  SignalSeverity,
  SignalRequest,
} from '@/lib/db/types/agent.types'

// Re-export types for external use
export type { AgentSignalType, SignalCategory, SignalSeverity }

/**
 * Default severity mapping for signal types
 * Single source of truth - used for ingestion and backfill
 *
 * Philosophy (Elastic/Splunk pattern):
 * - All signals get a severity, even events
 * - Explicit severity from agent always wins
 * - Sensible defaults inferred from signal type
 */
export const SIGNAL_TYPE_SEVERITY: Record<string, SignalSeverity> = {
  // Lifecycle events
  agent_starting: 'info',
  agent_stopping: 'info',
  config_updated: 'info',

  // Task events
  task_started: 'info',
  task_completed: 'info',
  task_failed: 'error',

  // Health/diagnostic
  heartbeat: 'debug',
  error: 'error',

  // Logs (explicit severity expected, but default to info)
  log: 'info',
}

const DEFAULT_SEVERITY: SignalSeverity = 'info'

/**
 * Derive severity from signal type when not explicitly provided
 * Ensures ALL signals have a severity (Elastic/Splunk pattern)
 */
function inferSeverity(signal: SignalRequest['signals'][0]): SignalSeverity {
  // Explicit severity from agent always wins
  if (signal.severity) {
    return signal.severity
  }
  // Infer from signal type, default to info
  return SIGNAL_TYPE_SEVERITY[signal.type] ?? DEFAULT_SEVERITY
}

/**
 * Derive category from signal type for backwards compatibility
 * Signals without explicit category get inferred from type
 */
function inferCategory(signal: SignalRequest['signals'][0]): SignalCategory {
  // Explicit category takes precedence
  if (signal.category) {
    return signal.category
  }
  // Log type signals are logs, everything else is an event
  return signal.type === 'log' ? 'log' : 'event'
}

/**
 * Record agent signals (heartbeat, logs, etc)
 */
export async function recordAgentSignals(
  workspaceId: string,
  agentKeyId: string,
  signals: SignalRequest['signals']
): Promise<void> {
  const supabase = await createSupabaseAdminClient()

  const signalRecords = signals.map(signal => ({
    workspace_id: workspaceId,
    agent_key_id: agentKeyId,
    category: inferCategory(signal),
    signal_type: signal.type,
    payload: signal.payload || null,
    severity: inferSeverity(signal),
    message: signal.message || null,
    received_at: signal.timestamp || new Date().toISOString(),
  }))

  const { error } = await supabase
    .from('agent_signals')
    // @ts-expect-error - payload type Record<string, unknown> is incompatible with Supabase Json column type
    .insert(signalRecords)

  if (error) {
    throw new Error(`Failed to record agent signals: ${error.message}`)
  }

  // Update workspace agent status on any activity signal
  // Any signal from the agent proves it's alive and connected
  const activitySignalTypes = [
    'heartbeat',
    'task_started',
    'task_completed',
    'task_failed',
    'agent_starting',
    'config_updated',
  ]
  const hasActivitySignal = signals.some(s => activitySignalTypes.includes(s.type))
  if (hasActivitySignal) {
    await updateWorkspaceAgentStatus(workspaceId, 'online')
  }
}

/**
 * Get agent signals for a workspace
 */
export async function getAgentSignals(
  workspaceId: string,
  options?: {
    category?: SignalCategory
    signal_type?: AgentSignalType
    severity?: SignalSeverity
    limit?: number
    offset?: number
    start_date?: string
    end_date?: string
  }
): Promise<{ signals: AgentSignal[]; total: number }> {
  const supabase = await createSupabaseAdminClient()

  let query = supabase
    .from('agent_signals')
    .select('*', { count: 'exact' })
    .eq('workspace_id', workspaceId)
    .order('received_at', { ascending: false })

  // Category filter (event or log)
  if (options?.category) {
    query = query.eq('category', options.category)
  }

  if (options?.signal_type) {
    query = query.eq('signal_type', options.signal_type)
  }

  if (options?.severity) {
    query = query.eq('severity', options.severity)
  }

  if (options?.start_date) {
    query = query.gte('received_at', options.start_date)
  }

  if (options?.end_date) {
    query = query.lte('received_at', options.end_date)
  }

  if (options?.limit) {
    query = query.limit(options.limit)
  }

  if (options?.offset) {
    query = query.range(options.offset, options.offset + (options.limit || 10) - 1)
  }

  const { data, error, count } = await query

  if (error) {
    throw new Error(`Failed to get agent signals: ${error.message}`)
  }

  return {
    // Cast data to AgentSignal[] - database schema matches but TypeScript infers string for enum columns
    signals: (data || []) as unknown as AgentSignal[],
    total: count || 0,
  }
}

/**
 * Get latest heartbeat for a workspace
 */
export async function getLatestHeartbeat(workspaceId: string): Promise<AgentSignal | null> {
  const supabase = await createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agent_signals')
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('signal_type', 'heartbeat')
    .order('received_at', { ascending: false })
    .limit(1)
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      return null // No heartbeat found
    }
    throw new Error(`Failed to get latest heartbeat: ${error.message}`)
  }

  // Cast data - database schema matches but TypeScript infers string for enum columns
  return data as unknown as AgentSignal
}

/**
 * Update workspace agent status
 */
async function updateWorkspaceAgentStatus(
  workspaceId: string,
  status: 'online' | 'offline'
): Promise<void> {
  const supabase = await createSupabaseAdminClient()

  const { error } = await supabase
    .from('workspaces')
    .update({
      agent_status: status,
      agent_last_heartbeat_at: new Date().toISOString(),
    })
    .eq('id', workspaceId)

  if (error) {
    console.error(`Failed to update workspace agent status: ${error.message}`)
  }
}

/**
 * Check for stale agents (no heartbeat in last 5 minutes)
 */
export async function checkStaleAgents(): Promise<string[]> {
  const supabase = await createSupabaseAdminClient()

  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString()

  // Get workspaces with stale agents
  const { data, error } = await supabase
    .from('workspaces')
    .select('id')
    .eq('agent_status', 'online')
    .lt('agent_last_heartbeat_at', fiveMinutesAgo)

  if (error) {
    console.error(`Failed to check stale agents: ${error.message}`)
    return []
  }

  // Update their status to offline
  const staleWorkspaceIds = (data || []).map(w => w.id)

  if (staleWorkspaceIds.length > 0) {
    await supabase
      .from('workspaces')
      .update({ agent_status: 'offline' })
      .in('id', staleWorkspaceIds)
  }

  return staleWorkspaceIds
}

/**
 * Signal type facet for chip generation
 */
export interface SignalTypeFacet {
  type: string
  count: number
}

/**
 * Search agent signals across message, signal_type, and payload
 * Returns signal type facets for Gmail-style chip refinement
 */
export async function searchAgentLogs(
  workspaceId: string,
  searchQuery: string,
  options?: {
    category?: SignalCategory
    severity?: SignalSeverity
    signalType?: string  // Filter to specific signal type (from chip click)
    limit?: number
    offset?: number
  }
): Promise<{ logs: AgentSignal[]; total: number; signalTypeFacets: SignalTypeFacet[] }> {
  const supabase = await createSupabaseAdminClient()

  let query = supabase
    .from('agent_signals')
    .select('*', { count: 'exact' })
    .eq('workspace_id', workspaceId)
    .order('received_at', { ascending: false })

  // SegmentedControl filters
  if (options?.category) {
    query = query.eq('category', options.category)
  }

  if (options?.severity) {
    query = query.eq('severity', options.severity)
  }

  // Chip filter (clicked signal type)
  if (options?.signalType) {
    query = query.eq('signal_type', options.signalType)
  }

  // Multi-field free text search (message, signal_type)
  // Note: payload::text cast not supported in PostgREST filters, would need RPC for JSONB search
  if (searchQuery) {
    const escaped = searchQuery.replace(/[%_]/g, '\\$&')
    const pattern = `%${escaped}%`
    // Also create snake_case version for signal_type matching
    // "Task Started" → "task_started" for signal_type search
    const snakeCased = searchQuery.toLowerCase().replace(/\s+/g, '_').replace(/[%_]/g, '\\$&')
    const snakePattern = `%${snakeCased}%`
    query = query.or(
      `message.ilike.${pattern},signal_type.ilike.${pattern},signal_type.ilike.${snakePattern}`
    )
  }

  if (options?.limit) {
    query = query.limit(options.limit)
  }

  if (options?.offset) {
    query = query.range(options.offset, options.offset + (options.limit || 10) - 1)
  }

  const { data, error, count } = await query

  if (error) {
    throw new Error(`Failed to search agent logs: ${error.message}`)
  }

  // Get signal type facets for chip generation (only when searching)
  const facets = searchQuery
    ? await getSignalTypeFacets(workspaceId, searchQuery, {
        category: options?.category,
        severity: options?.severity,
      })
    : []

  return {
    // Cast data - database schema matches but TypeScript infers string for enum columns
    logs: (data || []) as unknown as AgentSignal[],
    total: count || 0,
    signalTypeFacets: facets,
  }
}

/**
 * Get signal type counts for chip generation
 * Applies same base filters (search, category, severity) but groups by signal_type
 */
async function getSignalTypeFacets(
  workspaceId: string,
  searchQuery: string,
  options?: {
    category?: SignalCategory
    severity?: SignalSeverity
  }
): Promise<SignalTypeFacet[]> {
  const supabase = await createSupabaseAdminClient()

  // Build a query to get distinct signal types with counts
  // We need to use raw SQL via rpc or filter client-side
  // For simplicity, fetch matching signals and aggregate client-side
  // (acceptable for paginated results, could optimize with SQL later)

  let query = supabase
    .from('agent_signals')
    .select('signal_type')
    .eq('workspace_id', workspaceId)

  if (options?.category) {
    query = query.eq('category', options.category)
  }

  if (options?.severity) {
    query = query.eq('severity', options.severity)
  }

  // Apply same multi-field search (must match searchAgentLogs logic)
  if (searchQuery) {
    const escaped = searchQuery.replace(/[%_]/g, '\\$&')
    const pattern = `%${escaped}%`
    const snakeCased = searchQuery.toLowerCase().replace(/\s+/g, '_').replace(/[%_]/g, '\\$&')
    const snakePattern = `%${snakeCased}%`
    query = query.or(
      `message.ilike.${pattern},signal_type.ilike.${pattern},signal_type.ilike.${snakePattern}`
    )
  }

  // Limit to reasonable amount for facet aggregation
  query = query.limit(1000)

  const { data, error } = await query

  if (error) {
    console.error('Failed to get signal type facets:', error.message)
    return []
  }

  // Aggregate counts by signal_type
  const counts = new Map<string, number>()
  for (const row of data || []) {
    const type = row.signal_type as string
    counts.set(type, (counts.get(type) || 0) + 1)
  }

  // Convert to array and sort by count descending
  return Array.from(counts.entries())
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count)
}

/**
 * Get agent activity summary
 */
export async function getAgentActivitySummary(
  workspaceId: string,
  hours: number = 24
): Promise<{
  total_signals: number
  heartbeats: number
  tasks_started: number
  tasks_completed: number
  tasks_failed: number
  errors: number
  last_activity: string | null
}> {
  const supabase = await createSupabaseAdminClient()

  const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()

  // @ts-expect-error - RPC function may not be in generated types
  const { data, error } = await supabase.rpc('get_agent_activity_summary', {
    p_workspace_id: workspaceId,
    p_since: since,
  })

  if (error) {
    // Fallback to manual calculation if RPC doesn't exist
    const { signals } = await getAgentSignals(workspaceId, {
      start_date: since,
    })

    return {
      total_signals: signals.length,
      heartbeats: signals.filter(s => s.signal_type === 'heartbeat').length,
      tasks_started: signals.filter(s => s.signal_type === 'task_started').length,
      tasks_completed: signals.filter(s => s.signal_type === 'task_completed').length,
      tasks_failed: signals.filter(s => s.signal_type === 'task_failed').length,
      errors: signals.filter(s => s.signal_type === 'error').length,
      last_activity: signals[0]?.received_at || null,
    }
  }

  // Cast data as the RPC types may not be in generated types
  return data as unknown as {
    total_signals: number
    heartbeats: number
    tasks_started: number
    tasks_completed: number
    tasks_failed: number
    errors: number
    last_activity: string | null
  }
}

/**
 * Clean up old signals (retention policy)
 */
export async function cleanupOldSignals(retentionDays: number = 30): Promise<number> {
  const supabase = await createSupabaseAdminClient()

  const cutoffDate = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString()

  const { data, error } = await supabase
    .from('agent_signals')
    .delete()
    .lt('received_at', cutoffDate)
    .select('id')

  if (error) {
    throw new Error(`Failed to cleanup old signals: ${error.message}`)
  }

  return data?.length || 0
}

/**
 * Activity point for visualization
 */
export interface ActivityPoint {
  time: Date
  type: 'heartbeat' | 'task' | 'error'
}

/**
 * Get activity data for visualization (ActivityLine component)
 * Returns simplified signal data over a time range
 */
export async function getActivityLineData(
  workspaceId: string,
  hours: number = 24
): Promise<ActivityPoint[]> {
  const supabase = await createSupabaseAdminClient()

  const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()

  const { data, error } = await supabase
    .from('agent_signals')
    .select('signal_type, received_at')
    .eq('workspace_id', workspaceId)
    .gte('received_at', since)
    .order('received_at', { ascending: true })

  if (error) {
    console.error(`Failed to get activity line data: ${error.message}`)
    return []
  }

  // Map signal types to activity types
  return (data || []).map((signal: { signal_type: string; received_at: string }) => {
    let type: 'heartbeat' | 'task' | 'error' = 'heartbeat'

    if (signal.signal_type === 'error' || signal.signal_type === 'task_failed') {
      type = 'error'
    } else if (
      signal.signal_type === 'task_started' ||
      signal.signal_type === 'task_completed'
    ) {
      type = 'task'
    }

    return {
      time: new Date(signal.received_at),
      type,
    }
  })
}