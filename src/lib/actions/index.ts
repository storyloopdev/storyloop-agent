import { createSafeActionClient } from 'next-safe-action'

import { auth } from '@/lib/auth/config'

/**
 * Public action client (no authentication required)
 * Use for: registration, password reset, etc.
 */
export const publicAction = createSafeActionClient()

/**
 * Authenticated action client (requires valid session)
 * Use for: general user actions
 */
export const authAction = createSafeActionClient().use(async ({ next }) => {
  const session = await auth()

  if (!session?.user) {
    throw new Error('Unauthorized')
  }

  return next({
    ctx: {
      userId: session.user.id!,
      session,
      user: session.user,
    },
  })
})

/**
 * Admin action client (requires ADMIN role)
 * Use for: admin-only operations like settings, user management
 */
export const adminAction = createSafeActionClient().use(async ({ next }) => {
  const session = await auth()

  if (!session?.user) {
    throw new Error('Unauthorized')
  }

  if (session.user.role !== 'ADMIN') {
    throw new Error('Forbidden - Admin access required')
  }

  return next({
    ctx: {
      userId: session.user.id!,
      session,
      user: session.user,
    },
  })
})
