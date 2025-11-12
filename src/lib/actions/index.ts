import { createSafeActionClient } from 'next-safe-action'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getUserRole } from '@/lib/db/queries/users'
import { getCurrentOrganizationId } from '@/lib/organization/context'

/**
 * Public action client (no authentication required)
 * Use for: registration, password reset, invitation acceptance, etc.
 */
export const publicAction = createSafeActionClient()

/**
 * Authenticated action client (standard - no organization requirement)
 * Use for: profile completion, organization creation, listing user's organizations
 */
export const authAction = createSafeActionClient().use(async ({ next }) => {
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
 * Authenticated action client with organization context
 * Use for: actions that operate on organization-specific data
 */
export const authActionWithOrg = createSafeActionClient().use(async ({ next }) => {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Unauthorized')
  }

  // Get current organization
  const organizationId = await getCurrentOrganizationId()
  if (!organizationId) {
    throw new Error('No organization context - user must be in an organization')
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
      organizationId, // NEW: Inject organization context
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
 * Admin action client (requires ADMIN role and organization context)
 * Use for: admin-only operations like settings, user management
 */
export const adminAction = createSafeActionClient().use(async ({ next }) => {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Unauthorized')
  }

  const role = getUserRole(user)

  if (role !== 'ADMIN') {
    throw new Error('Forbidden - Admin access required')
  }

  // Get current organization
  const organizationId = await getCurrentOrganizationId()
  if (!organizationId) {
    throw new Error('No organization context - user must be in an organization')
  }

  const metadata = user.user_metadata as {
    name?: string
    username?: string
    role?: 'USER' | 'ADMIN'
  }

  return next({
    ctx: {
      userId: user.id,
      organizationId, // NEW: Inject organization context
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
