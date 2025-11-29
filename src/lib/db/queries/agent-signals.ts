// @ts-nocheck - Agent tables not yet in database.types.ts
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
    severity: signal.severity || null,
    message: signal.message || null,
    received_at: signal.timestamp || new Date().toISOString(),
  }))

  const { error } = await supabase
    .from('agent_signals' as any)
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
    .from('agent_signals' as any)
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
    signals: data || [],
    total: count || 0,
  }
}

/**
 * Get latest heartbeat for a workspace
 */
export async function getLatestHeartbeat(workspaceId: string): Promise<AgentSignal | null> {
  const supabase = await createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agent_signals' as any)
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

  return data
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
 * Get agent logs with search
 * Filters by category='log' to only show application logs (not events)
 */
export async function searchAgentLogs(
  workspaceId: string,
  searchQuery: string,
  options?: {
    severity?: SignalSeverity
    limit?: number
    offset?: number
  }
): Promise<{ logs: AgentSignal[]; total: number }> {
  const supabase = await createSupabaseAdminClient()

  let query = supabase
    .from('agent_signals' as any)
    .select('*', { count: 'exact' })
    .eq('workspace_id', workspaceId)
    .eq('category', 'log')  // Only application logs, not events
    .order('received_at', { ascending: false })

  // Search in message field
  if (searchQuery) {
    query = query.ilike('message', `%${searchQuery}%`)
  }

  if (options?.severity) {
    query = query.eq('severity', options.severity)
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

  return {
    logs: data || [],
    total: count || 0,
  }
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

  return data
}

/**
 * Clean up old signals (retention policy)
 */
export async function cleanupOldSignals(retentionDays: number = 30): Promise<number> {
  const supabase = await createSupabaseAdminClient()

  const cutoffDate = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString()

  const { data, error } = await supabase
    .from('agent_signals' as any)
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
    .from('agent_signals' as any)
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