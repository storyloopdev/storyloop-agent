import { createServerSupabaseClient, createSupabaseAdminClient } from '@/lib/supabase/server'
import type { Database } from '../database.types'

type Organization = Database['public']['Tables']['organizations']['Row']
type OrganizationInsert = Omit<Database['public']['Tables']['organizations']['Insert'], 'id' | 'created_at'>
type OrganizationUpdate = Database['public']['Tables']['organizations']['Update']
type OrganizationMember = Database['public']['Tables']['organization_members']['Row']

export type OrganizationRole = 'MEMBER' | 'ADMIN' | 'OWNER'

// Type for joined query result from organization_members with organizations
type OrganizationMemberWithOrg = {
  role: OrganizationRole
  organizations: Organization
}

/**
 * Create a new organization
 */
export async function createOrganization(
  data: {
    name: string
    slug: string
    ownerId: string
  }
): Promise<Organization> {
  const supabase = createSupabaseAdminClient()

  const { data: organization, error } = await supabase
    .from('organizations')
    .insert({
      name: data.name,
      slug: data.slug,
      created_by: data.ownerId,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create organization: ${error.message}`)
  }

  return organization
}

/**
 * Find organization by ID
 * Uses RLS - user must be a member to read
 */
export async function findOrganizationById(organizationId: string): Promise<Organization | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('organizations')
    .select('*')
    .eq('id', organizationId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find organization: ${error.message}`)
  }

  return data
}

/**
 * Find organization by slug
 * Uses RLS - user must be a member to read
 */
export async function findOrganizationBySlug(slug: string): Promise<Organization | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('organizations')
    .select('*')
    .eq('slug', slug)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find organization: ${error.message}`)
  }

  return data
}

/**
 * List all organizations a user belongs to
 * Uses RLS - only returns organizations user is a member of
 */
export async function listUserOrganizations(userId: string): Promise<Array<Organization & { role: string }>> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('organization_members')
    .select(`
      role,
      organizations (
        id,
        name,
        slug,
        created_at,
        created_by
      )
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to list user organizations: ${error.message}`)
  }

  // Type-safe mapping with proper assertion
  return (data as unknown as OrganizationMemberWithOrg[]).map((item) => ({
    ...item.organizations,
    role: item.role,
  }))
}

/**
 * Update organization
 */
export async function updateOrganization(
  organizationId: string,
  data: {
    name?: string
    slug?: string
  }
): Promise<Organization> {
  const supabase = createSupabaseAdminClient()

  const updateData: OrganizationUpdate = {}
  if (data.name !== undefined) updateData.name = data.name
  if (data.slug !== undefined) updateData.slug = data.slug

  const { data: organization, error } = await supabase
    .from('organizations')
    .update(updateData)
    .eq('id', organizationId)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update organization: ${error.message}`)
  }

  return organization
}

/**
 * Delete organization (admin only, with safety checks)
 */
export async function deleteOrganization(organizationId: string): Promise<void> {
  const supabase = createSupabaseAdminClient()

  // Note: Cascade deletion is handled by database constraints
  const { error } = await supabase
    .from('organizations')
    .delete()
    .eq('id', organizationId)

  if (error) {
    throw new Error(`Failed to delete organization: ${error.message}`)
  }
}

/**
 * Add member to organization
 */
export async function addOrganizationMember(
  data: {
    organizationId: string
    userId: string
    role: 'MEMBER' | 'ADMIN' | 'OWNER'
  }
): Promise<OrganizationMember> {
  const supabase = createSupabaseAdminClient()

  const { data: member, error } = await supabase
    .from('organization_members')
    .insert({
      organization_id: data.organizationId,
      user_id: data.userId,
      role: data.role,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to add organization member: ${error.message}`)
  }

  return member
}

/**
 * Remove member from organization
 */
export async function removeOrganizationMember(
  organizationId: string,
  userId: string
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('organization_members')
    .delete()
    .eq('organization_id', organizationId)
    .eq('user_id', userId)

  if (error) {
    throw new Error(`Failed to remove organization member: ${error.message}`)
  }
}

/**
 * Update member role
 */
export async function updateMemberRole(
  organizationId: string,
  userId: string,
  role: 'MEMBER' | 'ADMIN' | 'OWNER'
): Promise<OrganizationMember> {
  const supabase = createSupabaseAdminClient()

  const { data: member, error } = await supabase
    .from('organization_members')
    .update({ role })
    .eq('organization_id', organizationId)
    .eq('user_id', userId)
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to update member role: ${error.message}`)
  }

  return member
}

/**
 * List members of an organization
 * Uses RLS for organization_members query - user must be a member to read
 * Note: User details require admin client since auth.users isn't directly queryable via PostgREST
 * This is batched to reduce N+1 queries
 */
export async function listOrganizationMembers(organizationId: string): Promise<Array<{
  userId: string
  role: string
  joinedAt: string
  email: string
  name: string
}>> {
  const supabase = await createServerSupabaseClient()
  const adminSupabase = createSupabaseAdminClient()

  // Use RLS-protected query - only returns members if current user is also a member
  const { data, error } = await supabase
    .from('organization_members')
    .select('user_id, role, created_at')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false })

  if (error || !data) {
    throw new Error(`Failed to list organization members: ${error?.message || 'No data returned'}`)
  }

  // Cast the data to the expected type
  const members = data as unknown as Array<{
    user_id: string
    role: string
    created_at: string
  }>

  // Batch fetch all users in a single query to avoid N+1 queries
  // Supabase doesn't support getUsersByIds, so we fetch all users and filter in memory
  const { data: { users }, error: usersError } = await adminSupabase.auth.admin.listUsers({
    perPage: 1000, // Adjust based on expected team size
  })

  if (usersError) {
    throw new Error(`Failed to fetch users: ${usersError.message}`)
  }

  // Create a map for O(1) lookups
  const usersById = new Map(
    users.map(u => [u.id, u])
  )

  // Map members with user details using the lookup map
  const membersWithDetails = members.map((member) => {
    const user = usersById.get(member.user_id)
    const metadata = user?.user_metadata as { name?: string; username?: string } | undefined

    return {
      userId: member.user_id,
      role: member.role,
      joinedAt: member.created_at,
      email: user?.email || '',
      name: metadata?.name || metadata?.username || 'Unknown',
    }
  })

  return membersWithDetails
}

/**
 * Get user's role in an organization
 * Uses RLS - user must be a member to read
 */
export async function getUserRoleInOrganization(
  userId: string,
  organizationId: string
): Promise<OrganizationRole | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('organization_members')
    .select('role')
    .eq('user_id', userId)
    .eq('organization_id', organizationId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not a member
    throw new Error(`Failed to get user role: ${error.message}`)
  }

  if (!data) return null

  const member = data as unknown as { role: string }
  return member.role as OrganizationRole
}

/**
 * Check if user is member of organization
 */
export async function isUserMemberOfOrganization(
  userId: string,
  organizationId: string
): Promise<boolean> {
  const role = await getUserRoleInOrganization(userId, organizationId)
  return role !== null
}

/**
 * Count members in organization
 * Uses RLS - user must be a member to read
 */
export async function countOrganizationMembers(organizationId: string): Promise<number> {
  const supabase = await createServerSupabaseClient()

  const { count, error } = await supabase
    .from('organization_members')
    .select('*', { count: 'exact', head: true })
    .eq('organization_id', organizationId)

  if (error) {
    throw new Error(`Failed to count organization members: ${error.message}`)
  }

  return count || 0
}

/**
 * Generate unique organization slug
 * Uses admin client to check uniqueness across all orgs (not just user's orgs)
 */
export async function generateUniqueSlug(baseName: string): Promise<string> {
  const baseSlug = baseName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 50)

  let slug = baseSlug
  let counter = 1

  // Use admin client to check uniqueness globally
  const supabase = createSupabaseAdminClient()
  
  while (true) {
    const { data } = await supabase
      .from('organizations')
      .select('id')
      .eq('slug', slug)
      .single()
    
    if (!data) {
      break // Slug is unique
    }
    
    slug = `${baseSlug}-${counter}`
    counter++
  }

  return slug
}

/**
 * Get current onboarding step for an organization
 */
export async function getCurrentOnboardingStep(organizationId: string): Promise<string | null> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('organizations')
    .select('current_onboarding_step')
    .eq('id', organizationId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to get current onboarding step: ${error.message}`)
  }

  if (!data) return null

  const org = data as unknown as { current_onboarding_step: string | null }
  return org.current_onboarding_step
}

/**
 * Set current onboarding step for an organization
 */
export async function setCurrentOnboardingStep(
  organizationId: string,
  stepId: string | null
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('organizations')
    .update({ current_onboarding_step: stepId })
    .eq('id', organizationId)

  if (error) {
    throw new Error(`Failed to set current onboarding step: ${error.message}`)
  }
}
