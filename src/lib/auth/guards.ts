import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getUserRole, type UserMetadata } from '@/lib/db/queries/users'
import { getCurrentOrganizationId, getUserOrganizations, setCurrentOrganizationId } from '@/lib/organization/context'
import {
  getUserRoleInOrganization,
  type OrganizationRole,
} from '@/lib/db/queries/organizations'
import { OrgPermissions, PlatformPermissions } from '@/lib/permissions'
import type { User } from '@supabase/supabase-js'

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
  organizationId: string | null  // Nullable for users without organizations (incomplete onboarding)
  organizationRole: OrganizationRole | null
}

export type AdminSession = AuthSession & { role: 'ADMIN' }
export type OrgAdminSession = AuthSession & {
  organizationRole: 'ADMIN' | 'OWNER'
  organizationId: string  // Non-null override
}

/**
 * Get authenticated user with role and organization from Supabase Auth
 *
 * @returns AuthSession with user, role, and organizationId
 * @returns null if not authenticated
 */
async function getAuthSession(): Promise<AuthSession | null> {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  console.log('[getAuthSession] User check:', {
    hasUser: !!user,
    userId: user?.id,
    email: user?.email,
  })

  if (!user) {
    return null
  }

  let organizationId = await getCurrentOrganizationId()

  console.log('[getAuthSession] Organization context:', {
    currentOrgId: organizationId,
  })

  // If no organization context, return session without org
  // The caller can decide whether to auto-restore context
  if (!organizationId) {
    const orgs = await getUserOrganizations()
    console.log('[getAuthSession] No org context - fetched orgs:', {
      count: orgs.length,
      orgs: orgs.map(o => ({ id: o.id, name: o.name })),
    })

    if (orgs.length === 0) {
      console.log('[getAuthSession] No organizations found - session without org context')
      // Return session without organization (user needs to complete onboarding)
      return {
        user,
        role: getUserRole(user),
        userId: user.id,
        organizationId: null,
        organizationRole: null,
      }
    }

    // Found orgs but no context - use first org but don't persist yet
    // This avoids side effects in a getter function
    organizationId = orgs[0].id
    console.log('[getAuthSession] Using first available org (not persisted):', organizationId)
  }

  const organizationRole = organizationId
    ? await getUserRoleInOrganization(user.id, organizationId)
    : null

  console.log('[getAuthSession] Session created:', {
    userId: user.id,
    organizationId,
    organizationRole,
    platformRole: getUserRole(user),
  })

  return {
    user,
    role: getUserRole(user),
    userId: user.id,
    organizationId,
    organizationRole,
  }
}

/**
 * Ensure organization context is persisted
 *
 * If user has an organization in their session but it's not persisted in cookies,
 * this will persist it. This is useful for restoring lost context.
 */
async function ensureOrganizationContextPersisted(session: AuthSession): Promise<void> {
  if (!session.organizationId) return

  const currentOrgId = await getCurrentOrganizationId()

  // If session has org but cookie doesn't, restore it
  if (!currentOrgId && session.organizationId) {
    console.log('[ensureOrganizationContextPersisted] Restoring org context:', session.organizationId)
    await setCurrentOrganizationId(session.organizationId)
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

  console.log('[requireAuth] Session check:', {
    hasSession: !!session,
  })

  if (!session) {
    console.log('[requireAuth] No session - redirecting to /login')
    redirect('/login')
  }

  // Persist organization context if needed (auto-restore lost context)
  await ensureOrganizationContextPersisted(session)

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
 * Require organization ADMIN or OWNER role in server components
 *
 * @returns OrgAdminSession if authorized in current organization
 * @throws Redirects to /login if not authenticated, /forbidden if not org admin
 *
 * @example
 * ```typescript
 * export default async function SettingsPage() {
 *   const session = await requireOrgAdmin()
 *   // User is guaranteed to be ADMIN or OWNER in current organization
 * }
 * ```
 */
export async function requireOrgAdmin(): Promise<OrgAdminSession> {
  const session = await getAuthSession()

  console.log('[requireOrgAdmin] Session check:', {
    hasSession: !!session,
    organizationId: session?.organizationId,
    organizationRole: session?.organizationRole,
  })

  if (!session) {
    console.log('[requireOrgAdmin] No session - redirecting to /login')
    redirect('/login')
  }

  if (!session.organizationId) {
    console.log('[requireOrgAdmin] No organization - redirecting to /onboarding')
    redirect('/onboarding')
  }

  if (!OrgPermissions.isAdmin(session.organizationRole)) {
    console.log('[requireOrgAdmin] Not an admin - redirecting to /forbidden')
    redirect('/forbidden')
  }

  return session as OrgAdminSession
}

/**
 * Get session with organization admin check (non-redirecting)
 *
 * @returns Object with session and isOrgAdmin flag
 *
 * @example
 * ```typescript
 * export default async function DashboardPage() {
 *   const { session, isOrgAdmin } = await getSessionWithOrgAdminCheck()
 *   return <Dashboard showAdminPanel={isOrgAdmin} />
 * }
 * ```
 */
export async function getSessionWithOrgAdminCheck(): Promise<{
  session: AuthSession | null
  isOrgAdmin: boolean
}> {
  const session = await getAuthSession()
  return {
    session,
    isOrgAdmin: OrgPermissions.isAdmin(session?.organizationRole ?? null),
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
 * Checks if all required setup steps are complete for the current organization. If not complete:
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

  console.log('[requireSetupCompletion] Session check:', {
    hasSession: !!session,
    organizationId: session?.organizationId,
  })

  if (!session) {
    console.log('[requireSetupCompletion] No session - redirecting to /login')
    redirect('/login')
  }

  // If no organization, redirect to onboarding (user needs to complete profile/org setup)
  if (!session.organizationId) {
    console.log('[requireSetupCompletion] No organization - redirecting to /onboarding')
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
  const setupComplete = await isSetupComplete(session.organizationId)

  if (!setupComplete && PlatformPermissions.isAdmin(session.role)) {
    redirect('/onboarding')
  }

  // Non-admins are allowed to proceed - pages will show appropriate messages
  return session
}
