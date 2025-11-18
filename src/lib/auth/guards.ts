import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getUserRole, type UserMetadata } from '@/lib/db/queries/users'
import { getCurrentWorkspaceId, getUserWorkspaces, setCurrentWorkspaceId } from '@/lib/workspace/context'
import {
  getUserRoleInWorkspace,
  type WorkspaceRole,
} from '@/lib/db/queries/workspaces'
import { WorkspacePermissions, PlatformPermissions } from '@/lib/permissions'
import type { User } from '@supabase/supabase-js'
import { createLogger, sanitizeForLog } from '@/lib/logger'

const logger = createLogger({ module: 'auth-guards' })

/**
 * Authentication Guards for Server Components (Supabase)
 *
 * Reusable helpers for auth checks in server components and pages.
 * Provides type-safe guards with automatic redirects.
 */

export interface AuthSession {
  user: User
  role: 'USER' | 'ADMIN'
  userId: string
  workspaceId: string | null  // Nullable for users without workspaces (incomplete onboarding)
  workspaceRole: WorkspaceRole | null
}

export type AdminSession = AuthSession & { role: 'ADMIN' }
export type WorkspaceAdminSession = AuthSession & {
  workspaceRole: 'ADMIN' | 'OWNER'
  workspaceId: string  // Non-null override
}

/**
 * Get authenticated user with role and workspace from Supabase Auth
 *
 * @returns AuthSession with user, role, and workspaceId
 * @returns null if not authenticated
 */
async function getAuthSession(): Promise<AuthSession | null> {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  logger.debug('User check', sanitizeForLog({
    hasUser: !!user,
    userId: user?.id,
    email: user?.email,
  }))

  if (!user) {
    return null
  }

  let workspaceId = await getCurrentWorkspaceId()

  logger.debug('Workspace context', {
    currentWorkspaceId: workspaceId,
  })

  // If no workspace context, return session without workspace
  // The caller can decide whether to auto-restore context
  if (!workspaceId) {
    const workspaces = await getUserWorkspaces()
    logger.debug('No workspace context - fetched workspaces', {
      count: workspaces.length,
      workspaceNames: workspaces.map(w => w.name),
    })

    if (workspaces.length === 0) {
      logger.debug('No workspaces found - session without workspace context')
      // Return session without workspace (user needs to complete onboarding)
      return {
        user,
        role: getUserRole(user),
        userId: user.id,
        workspaceId: null,
        workspaceRole: null,
      }
    }

    // Found workspaces but no context - use first workspace but don't persist yet
    // This avoids side effects in a getter function
    workspaceId = workspaces[0].id
    logger.debug('Using first available workspace (not persisted)', { workspaceId })
  }

  const workspaceRole = workspaceId
    ? await getUserRoleInWorkspace(user.id, workspaceId)
    : null

  logger.debug('Session created', sanitizeForLog({
    userId: user.id,
    workspaceId,
    workspaceRole,
    platformRole: getUserRole(user),
  }))

  return {
    user,
    role: getUserRole(user),
    userId: user.id,
    workspaceId,
    workspaceRole,
  }
}

/**
 * Ensure workspace context is persisted
 *
 * If user has a workspace in their session but it's not persisted in cookies,
 * this will persist it. This is useful for restoring lost context.
 */
async function ensureWorkspaceContextPersisted(session: AuthSession): Promise<void> {
  if (!session.workspaceId) return

  const currentWorkspaceId = await getCurrentWorkspaceId()

  // If session has workspace but cookie doesn't, restore it
  if (!currentWorkspaceId && session.workspaceId) {
    logger.debug('Restoring workspace context', { workspaceId: session.workspaceId })
    await setCurrentWorkspaceId(session.workspaceId)
  }
}

/**
 * Require authenticated user in server components
 *
 * @returns AuthSession if authenticated
 * @throws Redirects to /login if not authenticated
 *
 * @example
 * ```typescript
 * export default async function ReviewPage() {
 *   const session = await requireAuth()
 *   // ... proceed with authenticated user
 * }
 * ```
 */
export async function requireAuth(): Promise<AuthSession> {
  const session = await getAuthSession()

  logger.debug('Session check', {
    hasSession: !!session,
  })

  if (!session) {
    logger.debug('No session - redirecting to /login')
    redirect('/login')
  }

  // Persist workspace context if needed (auto-restore lost context)
  await ensureWorkspaceContextPersisted(session)

  return session
}

/**
 * Require ADMIN role in server components
 *
 * @returns AdminSession if authorized
 * @throws Redirects to /login if not authenticated, /review if not admin
 *
 * @example
 * ```typescript
 * export default async function SettingsPage() {
 *   const session = await requireAdmin() // Type-safe: role is 'ADMIN'
 *   // ... proceed with admin user
 * }
 * ```
 */
export async function requireAdmin(): Promise<AdminSession> {
  const session = await getAuthSession()

  if (!session) {
    redirect('/login')
  }

  if (!PlatformPermissions.isAdmin(session.role)) {
    redirect('/forbidden')
  }

  return session as AdminSession
}

/**
 * Require workspace ADMIN or OWNER role in server components
 *
 * @returns WorkspaceAdminSession if authorized in current workspace
 * @throws Redirects to /login if not authenticated, /forbidden if not workspace admin
 *
 * @example
 * ```typescript
 * export default async function SettingsPage() {
 *   const session = await requireWorkspaceAdmin()
 *   // User is guaranteed to be ADMIN or OWNER in current workspace
 * }
 * ```
 */
export async function requireWorkspaceAdmin(): Promise<WorkspaceAdminSession> {
  const session = await getAuthSession()

  logger.debug('requireWorkspaceAdmin check', {
    hasSession: !!session,
    hasWorkspace: !!session?.workspaceId,
    workspaceRole: session?.workspaceRole,
  })

  if (!session) {
    logger.debug('No session - redirecting to /login')
    redirect('/login')
  }

  if (!session.workspaceId) {
    logger.debug('No workspace - redirecting to /onboarding')
    redirect('/onboarding')
  }

  if (!WorkspacePermissions.isAdmin(session.workspaceRole)) {
    logger.debug('Not an admin - redirecting to /forbidden')
    redirect('/forbidden')
  }

  return session as WorkspaceAdminSession
}

/**
 * Get session with workspace admin check (non-redirecting)
 *
 * @returns Object with session and isWorkspaceAdmin flag
 *
 * @example
 * ```typescript
 * export default async function DashboardPage() {
 *   const { session, isWorkspaceAdmin } = await getSessionWithWorkspaceAdminCheck()
 *   return <Dashboard showAdminPanel={isWorkspaceAdmin} />
 * }
 * ```
 */
export async function getSessionWithWorkspaceAdminCheck(): Promise<{
  session: AuthSession | null
  isWorkspaceAdmin: boolean
}> {
  const session = await getAuthSession()
  return {
    session,
    isWorkspaceAdmin: WorkspacePermissions.isAdmin(session?.workspaceRole ?? null),
  }
}

/**
 * Get session with admin check (non-redirecting)
 *
 * Useful when you need to check admin status without forcing a redirect.
 *
 * @returns Object with session and isAdmin flag
 *
 * @example
 * ```typescript
 * export default async function DashboardPage() {
 *   const { session, isAdmin } = await getSessionWithAdminCheck()
 *   return <Dashboard showAdminPanel={isAdmin} />
 * }
 * ```
 */
export async function getSessionWithAdminCheck(): Promise<{
  session: AuthSession | null
  isAdmin: boolean
}> {
  const session = await getAuthSession()
  return {
    session,
    isAdmin: PlatformPermissions.isAdmin(session?.role ?? null),
  }
}

/**
 * Require setup completion in server components
 *
 * Checks if all required setup steps are complete for the current workspace. If not complete:
 * - Admins are redirected to /onboarding
 * - Non-admins are allowed to proceed (they'll see messages on pages that need setup)
 *
 * @param options.allowBypassRoutes - Routes that should bypass this check (e.g., ['/onboarding', '/settings'])
 * @returns AuthSession if setup is complete or user is non-admin
 * @throws Redirects admins to /onboarding if setup is not complete
 *
 * @example
 * ```typescript
 * export default async function ReviewPage() {
 *   const session = await requireSetupCompletion({ allowBypassRoutes: ['/onboarding'] })
 *   // ... proceed
 * }
 * ```
 */
export async function requireSetupCompletion(options?: {
  allowBypassRoutes?: string[]
  currentPath?: string
}): Promise<AuthSession> {
  const session = await getAuthSession()

  logger.debug('requireSetupCompletion check', {
    hasSession: !!session,
    hasWorkspace: !!session?.workspaceId,
  })

  if (!session) {
    logger.debug('No session - redirecting to /login')
    redirect('/login')
  }

  // If no workspace, redirect to onboarding (user needs to complete profile/workspace setup)
  if (!session.workspaceId) {
    logger.debug('No workspace - redirecting to /onboarding')
    redirect('/onboarding')
  }

  // Allow bypass routes (like /onboarding, /settings) to proceed without setup check
  if (
    options?.currentPath &&
    options?.allowBypassRoutes?.some((route) => options.currentPath?.startsWith(route))
  ) {
    return session
  }

  // Check if setup is complete using the new setup status system
  const { isSetupComplete } = await import('@/lib/onboarding/status')
  const setupComplete = await isSetupComplete(session.workspaceId)

  if (!setupComplete && PlatformPermissions.isAdmin(session.role)) {
    redirect('/onboarding')
  }

  // Non-admins are allowed to proceed - pages will show appropriate messages
  return session
}
