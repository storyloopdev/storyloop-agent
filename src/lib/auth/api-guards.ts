import { auth } from '@/lib/auth/config'
import { NextResponse } from 'next/server'
import type { Session } from 'next-auth'

/**
 * API Guard Helpers
 *
 * Defense-in-depth authentication for API route handlers.
 * These helpers verify auth inside handlers (not just middleware).
 */

type AdminSession = Session & { user: { role: 'ADMIN' } }

/**
 * Require authenticated user for API routes
 *
 * @returns Session if authenticated, or 401 response
 *
 * @example
 * ```typescript
 * export async function GET(request: NextRequest) {
 *   const authResult = await requireAuthApi()
 *   if (authResult instanceof NextResponse) return authResult
 *
 *   const { session } = authResult
 *   // ... proceed with authenticated user
 * }
 * ```
 */
export async function requireAuthApi(): Promise<
  { session: Session; user: Session['user'] } | NextResponse
> {
  const session = await auth()

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  return { session, user: session.user }
}

/**
 * Require ADMIN role for API routes
 *
 * @returns Admin session if authorized, or 401/403 response
 *
 * @example
 * ```typescript
 * export async function POST(request: NextRequest) {
 *   const authResult = await requireAdminApi()
 *   if (authResult instanceof NextResponse) return authResult
 *
 *   const { session, user } = authResult
 *   // ... proceed with admin user (user.role is guaranteed 'ADMIN')
 * }
 * ```
 */
export async function requireAdminApi(): Promise<
  { session: AdminSession; user: AdminSession['user'] } | NextResponse
> {
  const session = await auth()

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (session.user.role !== 'ADMIN') {
    return NextResponse.json(
      { error: 'Forbidden - Admin access required' },
      { status: 403 }
    )
  }

  return { session: session as AdminSession, user: session.user as AdminSession['user'] }
}
