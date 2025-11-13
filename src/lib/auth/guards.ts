import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getUserRole, type UserMetadata } from '@/lib/db/queries/users'
import { getCurrentOrganizationId, getUserOrganizations } from '@/lib/organization/context'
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
  organizationId: string
  organizationRole: OrganizationRole | null
}

export type AdminSession = AuthSession & { role: 'ADMIN' }
export type OrgAdminSession = AuthSession & { organizationRole: 'ADMIN' | 'OWNER' }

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

  if (!user) {
    return null
  }

  const organizationId = await getCurrentOrganizationId()

  if (!organizationId) {
    const orgs = await getUserOrganizations()
    if (orgs.length === 0) {
      return null
    }
    return null
  }

  const organizationRole = await getUserRoleInOrganization(user.id, organizationId)

  return {
    user,
    role: getUserRole(user),
    userId: user.id,
    organizationId,
    organizationRole,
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

  if (!session) {
    redirect('/login')
  }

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

  if (!session) {
    redirect('/login')
  }

  if (!OrgPermissions.isAdmin(session.organizationRole)) {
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

  if (!session) {
    redirect('/login')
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
