import { auth } from '@/lib/auth/config'
import { redirect } from 'next/navigation'
import type { Session } from 'next-auth'

/**
 * Authentication Guards for Server Components
 *
 * Reusable helpers for auth checks in server components and pages.
 * Provides type-safe guards with automatic redirects.
 */

type AdminSession = Session & { user: { role: 'ADMIN' } }

/**
 * Require authenticated user in server components
 *
 * @returns Session if authenticated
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
export async function requireAuth(): Promise<Session> {
  const session = await auth()
  if (!session?.user) {
    redirect('/login')
  }
  return session
}

/**
 * Require ADMIN role in server components
 *
 * @returns Admin session if authorized
 * @throws Redirects to /login if not authenticated, /review if not admin
 *
 * @example
 * ```typescript
 * export default async function SettingsPage() {
 *   const session = await requireAdmin() // Type-safe: user.role is 'ADMIN'
 *   // ... proceed with admin user
 * }
 * ```
 */
export async function requireAdmin(): Promise<AdminSession> {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  if (session.user.role !== 'ADMIN') {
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
  session: Session | null
  isAdmin: boolean
}> {
  const session = await auth()
  return {
    session,
    isAdmin: session?.user?.role === 'ADMIN',
  }
}
