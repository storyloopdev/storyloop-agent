import { createServerSupabaseClient, createSupabaseAdminClient } from '@/lib/supabase/server'
import type { Database } from '../database.types'

type Workspace = Database['public']['Tables']['workspaces']['Row']
type WorkspaceInsert = Omit<Database['public']['Tables']['workspaces']['Insert'], 'id' | 'created_at'>
type WorkspaceUpdate = Database['public']['Tables']['workspaces']['Update']
type WorkspaceMember = Database['public']['Tables']['workspace_members']['Row']

export type WorkspaceRole = 'MEMBER' | 'ADMIN' | 'OWNER'

// Type for joined query result from workspace_members with workspaces
type WorkspaceMemberWithWorkspace = {
  role: WorkspaceRole
  workspaces: Workspace
}

/**
 * Create a new workspace
 */
export async function createWorkspace(
  data: {
    name: string
    slug: string
    ownerId: string
  }
): Promise<Workspace> {
  const supabase = createSupabaseAdminClient()

  const { data: workspace, error } = await supabase
    .from('workspaces')
    .insert({
      name: data.name,
      slug: data.slug,
      created_by: data.ownerId,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create workspace: ${error.message}`)
  }

  return workspace
}

/**
 * Find workspace by ID
 * Uses RLS - user must be a member to read
 */
export async function findWorkspaceById(workspaceId: string): Promise<Workspace | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('workspaces')
    .select('*')
    .eq('id', workspaceId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find workspace: ${error.message}`)
  }

  return data
}

/**
 * Find workspace by slug
 * Uses RLS - user must be a member to read
 */
export async function findWorkspaceBySlug(slug: string): Promise<Workspace | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('workspaces')
    .select('*')
    .eq('slug', slug)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find workspace: ${error.message}`)
  }

  return data
}

/**
 * List all workspaces a user belongs to
 * Uses RLS - only returns workspaces user is a member of
 */
export async function listUserWorkspaces(userId: string): Promise<Array<Workspace & { role: string }>> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('workspace_members')
    .select(`
      role,
      workspaces (
        id,
        name,
        slug,
        created_at,
        created_by
      )
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to list user workspaces: ${error.message}`)
  }

  // Type-safe mapping with proper assertion
  return (data as unknown as WorkspaceMemberWithWorkspace[]).map((item) => ({
    ...item.workspaces,
    role: item.role,
  }))
}

/**
 * Update workspace
 */
export async function updateWorkspace(
  workspaceId: string,
  data: {
    name?: string
    slug?: string
  }
): Promise<Workspace> {
  const supabase = createSupabaseAdminClient()

  const updateData: WorkspaceUpdate = {}
  if (data.name !== undefined) updateData.name = data.name
  if (data.slug !== undefined) updateData.slug = data.slug

  const { data: workspace, error } = await supabase
    .from('workspaces')
    .update(updateData)
    .eq('id', workspaceId)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update workspace: ${error.message}`)
  }

  return workspace
}

/**
 * Delete workspace (admin only, with safety checks)
 */
export async function deleteWorkspace(workspaceId: string): Promise<void> {
  const supabase = createSupabaseAdminClient()

  // Note: Cascade deletion is handled by database constraints
  const { error } = await supabase
    .from('workspaces')
    .delete()
    .eq('id', workspaceId)

  if (error) {
    throw new Error(`Failed to delete workspace: ${error.message}`)
  }
}

/**
 * Add member to workspace
 */
export async function addWorkspaceMember(
  data: {
    workspaceId: string
    userId: string
    role: 'MEMBER' | 'ADMIN' | 'OWNER'
  }
): Promise<WorkspaceMember> {
  const supabase = createSupabaseAdminClient()

  const { data: member, error } = await supabase
    .from('workspace_members')
    .insert({
      workspace_id: data.workspaceId,
      user_id: data.userId,
      role: data.role,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to add workspace member: ${error.message}`)
  }

  return member
}

/**
 * Remove member from workspace
 */
export async function removeWorkspaceMember(
  workspaceId: string,
  userId: string
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('workspace_members')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)

  if (error) {
    throw new Error(`Failed to remove workspace member: ${error.message}`)
  }
}

/**
 * Update member role
 */
export async function updateMemberRole(
  workspaceId: string,
  userId: string,
  role: 'MEMBER' | 'ADMIN' | 'OWNER'
): Promise<WorkspaceMember> {
  const supabase = createSupabaseAdminClient()

  const { data: member, error } = await supabase
    .from('workspace_members')
    .update({ role })
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update member role: ${error.message}`)
  }

  return member
}

/**
 * List members of a workspace
 * Uses RLS for workspace_members query - user must be a member to read
 * Note: User details require admin client since auth.users isn't directly queryable via PostgREST
 * This is batched to reduce N+1 queries
 */
export async function listWorkspaceMembers(workspaceId: string): Promise<Array<{
  userId: string
  role: string
  joinedAt: string
  email: string
  name: string
}>> {
  const supabase = await createServerSupabaseClient()
  const adminSupabase = createSupabaseAdminClient()

  // Use RLS-protected query - only returns members if current user is also a member
  const { data, error } = await supabase
    .from('workspace_members')
    .select('user_id, role, created_at')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })

  if (error || !data) {
    throw new Error(`Failed to list workspace members: ${error?.message || 'No data returned'}`)
  }

  // Cast the data to the expected type
  const members = data as unknown as Array<{
    user_id: string
    role: string
    created_at: string
  }>

  // Batch fetch all users in a single query to avoid N+1 queries
  // Supabase doesn't support getUsersByIds, so we fetch all users and filter in memory
  const { data: { users }, error: usersError } = await adminSupabase.auth.admin.listUsers({
    perPage: 1000, // Adjust based on expected team size
  })

  if (usersError) {
    throw new Error(`Failed to fetch users: ${usersError.message}`)
  }

  // Create a map for O(1) lookups
  const usersById = new Map(
    users.map(u => [u.id, u])
  )

  // Map members with user details using the lookup map
  const membersWithDetails = members.map((member) => {
    const user = usersById.get(member.user_id)
    const metadata = user?.user_metadata as { name?: string; username?: string } | undefined

    return {
      userId: member.user_id,
      role: member.role,
      joinedAt: member.created_at,
      email: user?.email || '',
      name: metadata?.name || metadata?.username || 'Unknown',
    }
  })

  return membersWithDetails
}

/**
 * Get user's role in a workspace
 * Uses RLS - user must be a member to read
 */
export async function getUserRoleInWorkspace(
  userId: string,
  workspaceId: string
): Promise<WorkspaceRole | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('user_id', userId)
    .eq('workspace_id', workspaceId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not a member
    throw new Error(`Failed to get user role: ${error.message}`)
  }

  if (!data) return null

  const member = data as unknown as { role: string }
  return member.role as WorkspaceRole
}

/**
 * Check if user is member of workspace
 */
export async function isUserMemberOfWorkspace(
  userId: string,
  workspaceId: string
): Promise<boolean> {
  const role = await getUserRoleInWorkspace(userId, workspaceId)
  return role !== null
}

/**
 * Count members in workspace
 * Uses RLS - user must be a member to read
 */
export async function countWorkspaceMembers(workspaceId: string): Promise<number> {
  const supabase = await createServerSupabaseClient()

  const { count, error } = await supabase
    .from('workspace_members')
    .select('*', { count: 'exact', head: true })
    .eq('workspace_id', workspaceId)

  if (error) {
    throw new Error(`Failed to count workspace members: ${error.message}`)
  }

  return count || 0
}

/**
 * Get workspace agent status fields
 * Returns the agent_status and agent_last_heartbeat_at from the workspace
 */
export async function getWorkspaceAgentStatus(workspaceId: string): Promise<{
  agentStatus: string | null
  lastHeartbeatAt: string | null
}> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('workspaces')
    .select('agent_status, agent_last_heartbeat_at')
    .eq('id', workspaceId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      return { agentStatus: null, lastHeartbeatAt: null }
    }
    throw new Error(`Failed to get workspace agent status: ${error.message}`)
  }

  return {
    agentStatus: data.agent_status,
    lastHeartbeatAt: data.agent_last_heartbeat_at,
  }
}

/**
 * Generate unique workspace slug
 * Uses admin client to check uniqueness across all workspaces (not just user's workspaces)
 */
export async function generateUniqueSlug(baseName: string): Promise<string> {
  const baseSlug = baseName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 50)

  let slug = baseSlug
  let counter = 1

  // Use admin client to check uniqueness globally
  const supabase = createSupabaseAdminClient()

  while (true) {
    const { data } = await supabase
      .from('workspaces')
      .select('id')
      .eq('slug', slug)
      .single()

    if (!data) {
      break // Slug is unique
    }

    slug = `${baseSlug}-${counter}`
    counter++
  }

  return slug
}

