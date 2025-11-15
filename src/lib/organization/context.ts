import { cookies } from 'next/headers'
import { createServerSupabaseClient } from '@/lib/supabase/server'

const ORG_COOKIE_NAME = 'adno_current_org'

/**
 * Get current organization ID from cookie or user metadata
 * Returns null if user has no organization context
 */
export async function getCurrentOrganizationId(): Promise<string | null> {
  const cookieStore = await cookies()
  const orgCookie = cookieStore.get(ORG_COOKIE_NAME)

  if (orgCookie?.value) {
    return orgCookie.value
  }

  // Fallback to user metadata
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return user?.user_metadata?.current_organization_id || null
}

/**
 * Set current organization ID (updates cookie and user metadata)
 */
export async function setCurrentOrganizationId(organizationId: string): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(ORG_COOKIE_NAME, organizationId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 365, // 1 year
  })

  // Also update user metadata for persistence
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    await supabase.auth.updateUser({
      data: {
        ...user.user_metadata,
        current_organization_id: organizationId,
      },
    })
  }
}

/**
 * Get all organizations the user is a member of
 */
export async function getUserOrganizations() {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return []
  }

  const { data } = await supabase
    .from('organization_members')
    .select('organization_id, role, organizations(*)')
    .eq('user_id', user.id)

  const members = (data || []) as unknown as Array<{
    organization_id: string
    role: string
    organizations: { name: string; slug: string } | null
  }>

  return members.map((member) => ({
    id: member.organization_id,
    role: member.role,
    name: member.organizations?.name || '',
    slug: member.organizations?.slug || '',
  }))
}

/**
 * Check if user is a member of a specific organization
 */
export async function isOrganizationMember(organizationId: string): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return false
  }

  const { data } = await supabase
    .from('organization_members')
    .select('id')
    .eq('organization_id', organizationId)
    .eq('user_id', user.id)
    .single()

  return !!data
}

/**
 * Get user's role in a specific organization
 */
export async function getUserRoleInOrganization(
  organizationId: string
): Promise<'OWNER' | 'ADMIN' | 'MEMBER' | null> {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return null
  }

  const { data } = await supabase
    .from('organization_members')
    .select('role')
    .eq('organization_id', organizationId)
    .eq('user_id', user.id)
    .single()

  if (!data) return null

  const member = data as unknown as { role: string }
  return member.role as 'OWNER' | 'ADMIN' | 'MEMBER'
}
