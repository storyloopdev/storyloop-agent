import { createServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { getUserRole } from '@/lib/db/queries/users'
import { PlatformPermissions } from '@/lib/permissions'
import type { User } from '@supabase/supabase-js'

/**
 * API Guard Helpers
 *
 * Defense-in-depth authentication for API route handlers.
 * These helpers verify auth inside handlers (not just proxy middleware).
 */

interface AuthSession {
  user: User
  role: 'USER' | 'ADMIN'
  userId: string
}

type AdminSession = AuthSession & { role: 'ADMIN' }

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
  { session: AuthSession } | NextResponse
> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const role = getUserRole(user)

  return {
    session: {
      user,
      role,
      userId: user.id,
    }
  }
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
 *   const { session } = authResult
 *   // ... proceed with admin user (session.role is guaranteed 'ADMIN')
 * }
 * ```
 */
export async function requireAdminApi(): Promise<
  { session: AdminSession } | NextResponse
> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const role = getUserRole(user)
  const isAdmin = PlatformPermissions.isAdmin(role)

  if (!isAdmin) {
    return NextResponse.json(
      { error: 'Forbidden - Admin access required' },
      { status: 403 }
    )
  }

  return {
    session: {
      user,
      role: 'ADMIN',
      userId: user.id,
    }
  }
}
