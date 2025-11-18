import { createSafeActionClient } from 'next-safe-action'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getUserRole } from '@/lib/db/queries/users'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'

/**
 * Public action client (no authentication required)
 * Use for: registration, password reset, invitation acceptance, etc.
 */
export const publicAction = createSafeActionClient({
  handleServerError(error) {
    // Return the error message to the client
    if (error instanceof Error) {
      return error.message
    }
    return 'An unexpected error occurred'
  },
})

/**
 * Authenticated action client (standard - no workspace requirement)
 * Use for: profile completion, workspace creation, listing user's workspaces
 */
export const authAction = createSafeActionClient({
  handleServerError(error) {
    // Return the error message to the client
    if (error instanceof Error) {
      return error.message
    }
    return 'An unexpected error occurred'
  },
}).use(async ({ next }) => {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Unauthorized')
  }

  const role = getUserRole(user)
  const metadata = user.user_metadata as {
    name?: string
    username?: string
    role?: 'USER' | 'ADMIN'
  }

  return next({
    ctx: {
      userId: user.id,
      user: {
        id: user.id,
        email: user.email || '',
        username: metadata?.username || '',
        name: metadata?.name || '',
        role: role,
      },
      session: { user },
    },
  })
})

/**
 * Authenticated action client with workspace context
 * Use for: actions that operate on workspace-specific data
 */
export const authActionWithWorkspace = createSafeActionClient({
  handleServerError(error) {
    // Return the error message to the client
    if (error instanceof Error) {
      return error.message
    }
    return 'An unexpected error occurred'
  },
}).use(async ({ next }) => {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Unauthorized')
  }

  // Get current workspace
  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error('No workspace selected. Please select or create a workspace.')
  }

  const role = getUserRole(user)
  const metadata = user.user_metadata as {
    name?: string
    username?: string
    role?: 'USER' | 'ADMIN'
  }

  return next({
    ctx: {
      userId: user.id,
      workspaceId, // Inject workspace context
      user: {
        id: user.id,
        email: user.email || '',
        username: metadata?.username || '',
        name: metadata?.name || '',
        role: role,
      },
      session: { user },
    },
  })
})

/**
 * Admin action client (requires ADMIN or OWNER role in current workspace)
 * Use for: admin-only operations like settings, user management
 */
export const adminAction = createSafeActionClient({
  handleServerError(error) {
    // Return the error message to the client
    if (error instanceof Error) {
      return error.message
    }
    return 'An unexpected error occurred'
  },
}).use(async ({ next }) => {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Unauthorized')
  }

  // Get current workspace
  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error('No workspace selected. Please select or create a workspace.')
  }

  // Check workspace-specific role (not global role)
  const { getUserRoleInWorkspace } = await import('@/lib/db/queries/workspaces')
  const workspaceRole = await getUserRoleInWorkspace(user.id, workspaceId)

  if (workspaceRole !== 'ADMIN' && workspaceRole !== 'OWNER') {
    throw new Error('Forbidden - Admin access required')
  }

  const metadata = user.user_metadata as {
    name?: string
    username?: string
    role?: 'USER' | 'ADMIN'
  }

  return next({
    ctx: {
      userId: user.id,
      workspaceId,
      user: {
        id: user.id,
        email: user.email || '',
        username: metadata?.username || '',
        name: metadata?.name || '',
        role: getUserRole(user),
      },
      session: { user },
    },
  })
})