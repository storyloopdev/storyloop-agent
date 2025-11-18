import { createSupabaseServerClient, createSupabaseAdminClient } from '@/lib/supabase/server'

export interface UserMetadata {
  role?: 'ADMIN' | 'USER'
  name?: string
  username?: string
}

/**
 * Find user by email (from Supabase Auth)
 * Uses paginated admin API to avoid loading all users
 */
export async function findUserByEmail(email: string) {
  const supabase = createSupabaseAdminClient()

  // Use pagination to avoid loading all users
  let page = 1
  const perPage = 1000 // Max per page
  
  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage,
    })

    if (error) {
      throw new Error(`Failed to list users: ${error.message}`)
    }

    const user = data.users.find(u => u.email?.toLowerCase() === email.toLowerCase())
    if (user) {
      return user
    }

    // If we got fewer users than perPage, we've reached the end
    if (data.users.length < perPage) {
      break
    }

    page++
  }

  return null
}

/**
 * Find user by ID (from Supabase Auth)
 */
export async function findUserById(id: string) {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase.auth.admin.getUserById(id)

  if (error) {
    if (error.message.includes('not found')) return null
    throw new Error(`Failed to find user: ${error.message}`)
  }

  return data.user
}

/**
 * Get user role from metadata
 */
export function getUserRole(user: { user_metadata?: UserMetadata | Record<string, unknown> }): 'ADMIN' | 'USER' {
  const metadata = user.user_metadata as UserMetadata
  return metadata?.role || 'USER'
}

/**
 * Check if user is admin
 */
export function isUserAdmin(user: { user_metadata?: UserMetadata | Record<string, unknown> }): boolean {
  return getUserRole(user) === 'ADMIN'
}

/**
 * List all users (from Supabase Auth)
 * WARNING: This loads all users - use with caution for large user bases
 * Consider using pagination or filtering in your use case
 */
export async function listUsers(options?: { page?: number; perPage?: number }) {
  const supabase = createSupabaseAdminClient()
  const page = options?.page ?? 1
  const perPage = options?.perPage ?? 1000

  const { data, error } = await supabase.auth.admin.listUsers({
    page,
    perPage,
  })

  if (error) {
    throw new Error(`Failed to list users: ${error.message}`)
  }

  return data.users
}

/**
 * Count total users (from Supabase Auth)
 * WARNING: This loads all users to count - inefficient for large user bases
 * Consider using a database view or cached count instead
 */
export async function countUsers(): Promise<number> {
  const supabase = createSupabaseAdminClient()

  // Load first page to get total count if available, otherwise count manually
  const { data, error } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1,
  })

  if (error) {
    throw new Error(`Failed to count users: ${error.message}`)
  }

  // If Supabase provides total count in response, use it
  // Otherwise, we'd need to paginate through all users (inefficient)
  // For now, return a placeholder - consider implementing a database view
  // that counts auth.users via a function
  throw new Error('countUsers() is not efficiently implementable via auth.admin API. Consider using a database function or view.')
}

/**
 * Get current authenticated user
 */
export async function getCurrentUser() {
  const supabase = await createSupabaseServerClient()

  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    return null
  }

  return user
}

/**
 * Update user metadata
 */
export async function updateUserMetadata(userId: string, metadata: Partial<UserMetadata>) {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase.auth.admin.updateUserById(userId, {
    user_metadata: metadata,
  })

  if (error) {
    throw new Error(`Failed to update user metadata: ${error.message}`)
  }

  return data.user
}

/**
 * Find user by username (from Supabase Auth)
 * Uses paginated admin API to avoid loading all users
 */
export async function findUserByUsername(username: string) {
  const supabase = createSupabaseAdminClient()

  // Use pagination to avoid loading all users
  let page = 1
  const perPage = 1000 // Max per page
  
  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage,
    })

    if (error) {
      throw new Error(`Failed to list users: ${error.message}`)
    }

    const user = data.users.find(u => {
      const metadata = u.user_metadata as UserMetadata
      return metadata?.username?.toLowerCase() === username.toLowerCase()
    })
    
    if (user) {
      return user
    }

    // If we got fewer users than perPage, we've reached the end
    if (data.users.length < perPage) {
      break
    }

    page++
  }

  return null
}

/**
 * Update user role
 */
export async function updateUserRole(userId: string, role: 'ADMIN' | 'USER') {
  const supabase = createSupabaseAdminClient()

  // Get current user data
  const user = await findUserById(userId)
  if (!user) {
    throw new Error('User not found')
  }

  // Update user_metadata with new role
  const { data, error } = await supabase.auth.admin.updateUserById(userId, {
    user_metadata: {
      ...user.user_metadata,
      role,
    },
  })

  if (error) {
    throw new Error(`Failed to update user role: ${error.message}`)
  }

  return data.user
}

/**
 * Delete user
 */
export async function deleteUser(userId: string) {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase.auth.admin.deleteUser(userId)

  if (error) {
    throw new Error(`Failed to delete user: ${error.message}`)
  }
}
