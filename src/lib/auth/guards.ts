import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getUserRole, type UserMetadata } from '@/lib/db/queries/users'
import { getCurrentOrganizationId, getUserOrganizations } from '@/lib/organization/context'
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
  organizationId: string // Current organization context
}

export type AdminSession = AuthSession & { role: 'ADMIN' }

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

  // Get current organization
  const organizationId = await getCurrentOrganizationId()

  // If no organization context, check if user has any organizations
  if (!organizationId) {
    const orgs = await getUserOrganizations()
    if (orgs.length === 0) {
      // User exists but has no organizations - shouldn't happen due to trigger
      // but handle gracefully
      return null
    }
    // User has organizations but no current one set - this will trigger redirect
    return null
  }

  return {
    user,
    role: getUserRole(user),
    userId: user.id,
    organizationId,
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

  if (session.role !== 'ADMIN') {
    redirect('/review')
  }

  return session as AdminSession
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
    isAdmin: session?.role === 'ADMIN',
  }
}

/**
 * Require Azure DevOps setup completion in server components
 *
 * Checks if Azure DevOps is configured for the current organization. If not configured:
 * - Admins are redirected to /settings/ado
 * - Non-admins are allowed to proceed (they'll see messages on pages that need setup)
 *
 * @param options.allowBypassRoutes - Routes that should bypass this check (e.g., ['/settings/ado'])
 * @returns AuthSession if setup is complete or user is non-admin
 * @throws Redirects admins to /settings/ado if setup is not complete
 *
 * @example
 * ```typescript
 * export default async function ReviewPage() {
 *   const session = await requireSetupCompletion({ allowBypassRoutes: ['/settings/ado'] })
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

  // Allow bypass routes (like /settings/ado) to proceed without setup check
  if (
    options?.currentPath &&
    options?.allowBypassRoutes?.some((route) => options.currentPath?.startsWith(route))
  ) {
    return session
  }

  // Check if ADO is configured for this organization
  const supabase = await createServerSupabaseClient()
  const { data: org } = await supabase
    .from('organizations')
    .select('ado_organization, ado_project, ado_pat_token_encrypted')
    .eq('id', session.organizationId)
    .single()

  const isADOConfigured =
    org && org.ado_organization && org.ado_project && org.ado_pat_token_encrypted

  if (!isADOConfigured && session.role === 'ADMIN') {
    redirect('/settings/ado')
  }

  // Non-admins are allowed to proceed - pages will show appropriate messages
  return session
}
