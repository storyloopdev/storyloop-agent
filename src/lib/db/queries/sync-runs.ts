import { createSupabaseAdminClient } from '@/lib/supabase/server'
import type { Database } from '../database.types'

type SyncRun = Database['public']['Tables']['sync_runs']['Row']
type SyncRunInsert = Database['public']['Tables']['sync_runs']['Insert']
type SyncRunUpdate = Database['public']['Tables']['sync_runs']['Update']

export type SyncRunStatus = 'RUNNING' | 'SUCCESS' | 'FAILED'

/**
 * Create and start a new sync run (workspace-scoped)
 */
export async function startSyncRun(
  workspaceId: string,
  configurationId: string,
  scope: string
): Promise<SyncRun> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('sync_runs')
    .insert({
      status: 'RUNNING',
      configuration_id: configurationId,
      scope,
      fetched: 0,
      imported: 0,
      updated: 0,
      skipped: 0,
      started_at: new Date().toISOString(),
      workspace_id: workspaceId,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to start sync run: ${error.message}`)
  }

  return data
}

/**
 * Mark sync run as completed
 */
export async function completeSyncRun(
  id: string,
  stats: { fetched: number; imported: number; updated: number; skipped: number }
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('sync_runs')
    .update({
      status: 'SUCCESS',
      fetched: stats.fetched,
      imported: stats.imported,
      updated: stats.updated,
      skipped: stats.skipped,
      finished_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)

  if (error) {
    throw new Error(`Failed to complete sync run: ${error.message}`)
  }
}

/**
 * Mark sync run as failed
 */
export async function failSyncRun(id: string, errorMessage: string): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('sync_runs')
    .update({
      status: 'FAILED',
      error: errorMessage,
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)

  if (error) {
    throw new Error(`Failed to fail sync run: ${error.message}`)
  }
}

/**
 * Get latest sync run (workspace-scoped)
 */
export async function getLatestSyncRun(workspaceId: string): Promise<SyncRun | null> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('sync_runs')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // No sync runs yet
    throw new Error(`Failed to get latest sync run: ${error.message}`)
  }

  return data
}

/**
 * List recent sync runs (workspace-scoped)
 */
export async function listRecentSyncRuns(workspaceId: string, limit = 10): Promise<SyncRun[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('sync_runs')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Failed to list sync runs: ${error.message}`)
  }

  return data
}

/**
 * Get sync run by ID (workspace-scoped)
 */
export async function getSyncRunById(id: string, workspaceId: string): Promise<SyncRun | null> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('sync_runs')
    .select('*')
    .eq('id', id)
    .eq('workspace_id', workspaceId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null
    throw new Error(`Failed to get sync run: ${error.message}`)
  }

  return data
}

/**
 * Count sync runs by status (workspace-scoped)
 */
export async function countSyncRunsByStatus(status: SyncRunStatus, workspaceId: string): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const { count, error } = await supabase
    .from('sync_runs')
    .select('*', { count: 'exact', head: true })
    .eq('status', status)
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to count sync runs: ${error.message}`)
  }

  return count || 0
}

/**
 * Delete old sync runs (workspace-scoped)
 */
export async function deleteOldSyncRuns(workspaceId: string, olderThanDays = 30): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const cutoff = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000).toISOString()

  const { data, error } = await supabase
    .from('sync_runs')
    .delete()
    .eq('workspace_id', workspaceId)
    .lt('created_at', cutoff)
    .select()

  if (error) {
    throw new Error(`Failed to delete old sync runs: ${error.message}`)
  }

  return data.length
}
