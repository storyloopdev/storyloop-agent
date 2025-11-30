import { cookies } from 'next/headers'
import { createServerSupabaseClient } from '@/lib/supabase/server'

const WORKSPACE_COOKIE_NAME = 'adno_current_workspace'

/**
 * Get current workspace ID from cookie or user metadata
 * Returns null if user has no workspace context
 */
export async function getCurrentWorkspaceId(): Promise<string | null> {
  const cookieStore = await cookies()
  const workspaceCookie = cookieStore.get(WORKSPACE_COOKIE_NAME)

  if (workspaceCookie?.value) {
    return workspaceCookie.value
  }

  // Fallback to user metadata
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return user?.user_metadata?.current_workspace_id || null
}

/**
 * Set current workspace ID (updates cookie and user metadata)
 */
export async function setCurrentWorkspaceId(workspaceId: string): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(WORKSPACE_COOKIE_NAME, workspaceId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 365, // 1 year
  })

  // Also update user metadata for persistence
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    await supabase.auth.updateUser({
      data: {
        ...user.user_metadata,
        current_workspace_id: workspaceId,
      },
    })
  }
}

/**
 * Get all workspaces the user is a member of
 */
export async function getUserWorkspaces() {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return []
  }

  const { data } = await supabase
    .from('workspace_members')
    .select('workspace_id, role, workspaces(*)')
    .eq('user_id', user.id)

  // Type the response properly - Supabase returns this shape from the join
  type WorkspaceMemberRow = {
    workspace_id: string
    role: string
    workspaces: { name: string; slug: string } | null
  }

  const members: WorkspaceMemberRow[] = (data as WorkspaceMemberRow[] | null) ?? []

  return members.map((member) => ({
    id: member.workspace_id,
    role: member.role,
    name: member.workspaces?.name || '',
    slug: member.workspaces?.slug || '',
  }))
}

/**
 * Check if user is a member of a specific workspace
 */
export async function isWorkspaceMember(workspaceId: string): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return false
  }

  const { data } = await supabase
    .from('workspace_members')
    .select('id')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .single()

  return !!data
}

/**
 * Get user's role in a specific workspace
 */
export async function getUserRoleInWorkspace(
  workspaceId: string
): Promise<'OWNER' | 'ADMIN' | 'MEMBER' | null> {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return null
  }

  const { data } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .single()

  if (!data) return null

  // Type guard for workspace role
  const role = (data as { role: string }).role
  if (role === 'OWNER' || role === 'ADMIN' || role === 'MEMBER') {
    return role
  }
  return null
}