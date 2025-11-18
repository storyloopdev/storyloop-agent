import { createSupabaseAdminClient } from '@/lib/supabase/server'
import type { Database } from '../database.types'
import { AGENT_DEFAULT_CONCURRENCY } from '@/lib/constants'

type Agent = Database['public']['Tables']['agents']['Row']
type AgentInsert = Database['public']['Tables']['agents']['Insert']
type AgentUpdate = Database['public']['Tables']['agents']['Update']
type Json = Database['public']['Tables']['agents']['Row']['metadata']

export type AgentType = 'CLARITY_SUGGESTION' | 'ADO_SYNC' | 'CONSENSUS_EVALUATION'
export type AgentStatus = 'IDLE' | 'PROCESSING' | 'OFFLINE'

/**
 * Register or update an agent (upsert by worker_id + type)
 */
export async function registerAgent(data: {
  workerId: string
  agentType: AgentType
  workspaceId: string
  metadata?: Json
}): Promise<Agent> {
  const supabase = createSupabaseAdminClient()

  // First try to find existing agent
  const { data: existing } = await supabase
    .from('agents')
    .select('*')
    .eq('worker_id', data.workerId)
    .eq('type', data.agentType)
    .single()

  if (existing) {
    // Update existing agent
    const { data: updated, error } = await supabase
      .from('agents')
      .update({
        status: 'IDLE' as const,
        metadata: data.metadata ?? existing.metadata,
        last_heartbeat_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to update agent: ${error.message}`)
    }

    return updated
  } else {
    // Create new agent
    const { data: created, error } = await supabase
      .from('agents')
      .insert({
        worker_id: data.workerId,
        type: data.agentType,
        workspace_id: data.workspaceId,
        status: 'IDLE' as const,
        metadata: data.metadata,
        last_heartbeat_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to register agent: ${error.message}`)
    }

    return created
  }
}

/**
 * Update agent heartbeat timestamp and status
 */
export async function updateHeartbeat(workerId: string, status: AgentStatus): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('agents')
    .update({
      last_heartbeat_at: new Date().toISOString(),
      status,
    })
    .eq('worker_id', workerId)

  if (error) {
    throw new Error(`Failed to update heartbeat: ${error.message}`)
  }
}

/**
 * Mark agent as offline
 */
export async function markAgentOffline(workerId: string, agentType: AgentType): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('agents')
    .update({
      status: 'OFFLINE' as const,
      updated_at: new Date().toISOString(),
    })
    .eq('worker_id', workerId)
    .eq('type', agentType)

  if (error) {
    throw new Error(`Failed to mark agent offline: ${error.message}`)
  }
}

/**
 * Get agent configuration
 */
export async function getAgentConfig(
  workerId: string,
  agentType: AgentType
): Promise<{ enabled: boolean; desiredConcurrency: number } | null> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agents')
    .select('enabled')
    .eq('worker_id', workerId)
    .eq('type', agentType)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to get agent config: ${error.message}`)
  }

  return {
    enabled: data.enabled,
    desiredConcurrency: AGENT_DEFAULT_CONCURRENCY,
  }
}

/**
 * List agents by type
 */
export async function listAgentsByType(agentType: AgentType): Promise<Agent[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agents')
    .select('*')
    .eq('type', agentType)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to list agents: ${error.message}`)
  }

  return data
}

/**
 * List all agents
 */
export async function listAllAgents(): Promise<Agent[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('agents')
    .select('*')
    .order('type', { ascending: true })
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to list all agents: ${error.message}`)
  }

  return data
}

/**
 * Update agent enabled status
 */
export async function updateAgentEnabled(
  agentType: AgentType,
  enabled: boolean
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('agents')
    .update({
      enabled,
      updated_at: new Date().toISOString(),
    })
    .eq('type', agentType)

  if (error) {
    throw new Error(`Failed to update agent enabled status: ${error.message}`)
  }
}

/**
 * Update agent concurrency
 * Note: Concurrency is currently hardcoded to 3 as the database schema
 * does not include a desired_concurrency column. This function exists
 * for API compatibility but does not persist the value.
 */
export async function updateAgentConcurrency(
  agentType: AgentType,
  desiredConcurrency: number
): Promise<void> {
  // No-op: concurrency is hardcoded until schema supports dynamic configuration
  return Promise.resolve()
}

/**
 * Count active agents by type (IDLE or PROCESSING)
 */
export async function countOnlineAgents(agentType: AgentType): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const { count, error } = await supabase
    .from('agents')
    .select('*', { count: 'exact', head: true })
    .eq('type', agentType)
    .in('status', ['IDLE', 'PROCESSING'])

  if (error) {
    throw new Error(`Failed to count active agents: ${error.message}`)
  }

  return count || 0
}

/**
 * Clean up stale agents (no heartbeat in last 5 minutes)
 */
export async function cleanupStaleAgents(): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString()

  const { data, error } = await supabase
    .from('agents')
    .update({
      status: 'OFFLINE' as const,
      updated_at: new Date().toISOString(),
    })
    .in('status', ['IDLE', 'PROCESSING'])
    .lt('last_heartbeat_at', fiveMinutesAgo)
    .select()

  if (error) {
    throw new Error(`Failed to cleanup stale agents: ${error.message}`)
  }

  return data.length
}

/**
 * Get aggregate stats grouped by agent type
 */
export async function getStatsByType(): Promise<Array<{
  type: AgentType
  enabled: boolean
  desiredConcurrency: number
  totalAgents: number
  activeAgents: number
  processingAgents: number
  offlineAgents: number
  totalJobsProcessed: number
  totalJobsSucceeded: number
  totalJobsFailed: number
  avgProcessingMs: number | null
  lastHeartbeatAt: string | null
}>> {
  const supabase = createSupabaseAdminClient()

  const { data: agents, error } = await supabase
    .from('agents')
    .select('*')
    .order('type', { ascending: true })

  if (error) {
    throw new Error(`Failed to get agent stats: ${error.message}`)
  }

  // Group by agent type
  const statsByType = new Map<AgentType, any>()

  for (const agent of agents) {
    if (!statsByType.has(agent.type)) {
      statsByType.set(agent.type, {
        type: agent.type,
        enabled: agent.enabled,
        desiredConcurrency: AGENT_DEFAULT_CONCURRENCY,
        totalAgents: 0,
        activeAgents: 0,
        processingAgents: 0,
        offlineAgents: 0,
        totalJobsProcessed: 0,
        totalJobsSucceeded: 0,
        totalJobsFailed: 0,
        avgProcessingMs: null,
        lastHeartbeatAt: null,
      })
    }

    const stats = statsByType.get(agent.type)!
    stats.totalAgents++

    if (agent.status === 'IDLE' || agent.status === 'PROCESSING') {
      stats.activeAgents++
      if (agent.status === 'PROCESSING') {
        stats.processingAgents++
      }
    } else {
      stats.offlineAgents++
    }

    // Update last heartbeat to most recent
    if (agent.last_heartbeat_at && (!stats.lastHeartbeatAt || agent.last_heartbeat_at > stats.lastHeartbeatAt)) {
      stats.lastHeartbeatAt = agent.last_heartbeat_at
    }
  }

  return Array.from(statsByType.values())
}

/**
 * Update config for all agents of a specific type
 */
export async function updateConfigByType(
  agentType: AgentType,
  config: { enabled?: boolean; desiredConcurrency?: number }
): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const updateData: Record<string, any> = {
    updated_at: new Date().toISOString(),
  }

  if (config.enabled !== undefined) {
    updateData.enabled = config.enabled
  }

  const { data, error} = await supabase
    .from('agents')
    .update(updateData)
    .eq('type', agentType)
    .select()

  if (error) {
    throw new Error(`Failed to update agent config: ${error.message}`)
  }

  return data.length
}

/**
 * Mark stale agents as offline (agents with heartbeat older than threshold)
 */
export async function markStaleAsOffline(staleThresholdMs: number): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const cutoff = new Date(Date.now() - staleThresholdMs).toISOString()

  const { data, error } = await supabase
    .from('agents')
    .update({
      status: 'OFFLINE' as const,
      updated_at: new Date().toISOString(),
    })
    .in('status', ['IDLE', 'PROCESSING'])
    .lt('last_heartbeat_at', cutoff)
    .select()

  if (error) {
    throw new Error(`Failed to mark stale agents offline: ${error.message}`)
  }

  return data.length
}

