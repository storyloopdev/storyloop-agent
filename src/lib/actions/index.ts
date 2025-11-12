import { createSafeActionClient } from 'next-safe-action'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getUserRole } from '@/lib/db/queries/users'

/**
 * Public action client (no authentication required)
 * Use for: registration, password reset, invitation acceptance, etc.
 */
export const publicAction = createSafeActionClient()

/**
 * Authenticated action client (requires valid Supabase session)
 * Use for: general user actions
 */
export const authAction = createSafeActionClient().use(async ({ next }) => {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Unauthorized')
  }

  const role = getUserRole(user)
  const metadata = user.user_metadata as { name?: string; username?: string; role?: 'USER' | 'ADMIN' }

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
 * Admin action client (requires ADMIN role)
 * Use for: admin-only operations like settings, user management
 */
export const adminAction = createSafeActionClient().use(async ({ next }) => {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Unauthorized')
  }

  const role = getUserRole(user)

  if (role !== 'ADMIN') {
    throw new Error('Forbidden - Admin access required')
  }

  const metadata = user.user_metadata as { name?: string; username?: string; role?: 'USER' | 'ADMIN' }

  return next({
    ctx: {
      userId: user.id,
      user: {
        id: user.id,
        email: user.email || '',
        username: metadata?.username || '',
        name: metadata?.name || '',
        role: 'ADMIN',
      },
      session: { user },
    },
  })
})
