import { createSupabaseServerClient, createSupabaseAdminClient } from '../supabase'

export interface UserMetadata {
  role?: 'ADMIN' | 'USER'
  name?: string
  username?: string
}

/**
 * Find user by email (from Supabase Auth)
 */
export async function findUserByEmail(email: string) {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase.auth.admin.listUsers()

  if (error) {
    throw new Error(`Failed to list users: ${error.message}`)
  }

  return data.users.find(u => u.email === email) || null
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
export function getUserRole(user: { user_metadata?: any }): 'ADMIN' | 'USER' {
  const metadata = user.user_metadata as UserMetadata
  return metadata?.role || 'USER'
}

/**
 * Check if user is admin
 */
export function isUserAdmin(user: { user_metadata?: any }): boolean {
  return getUserRole(user) === 'ADMIN'
}

/**
 * List all users (from Supabase Auth)
 */
export async function listUsers() {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase.auth.admin.listUsers()

  if (error) {
    throw new Error(`Failed to list users: ${error.message}`)
  }

  return data.users
}

/**
 * Count total users (from Supabase Auth)
 */
export async function countUsers(): Promise<number> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase.auth.admin.listUsers()

  if (error) {
    throw new Error(`Failed to count users: ${error.message}`)
  }

  return data.users.length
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
 * Find user by username
 */
export async function findUserByUsername(username: string) {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase.auth.admin.listUsers()

  if (error) {
    throw new Error(`Failed to list users: ${error.message}`)
  }

  return data.users.find(u => {
    const metadata = u.user_metadata as UserMetadata
    return metadata?.username === username
  }) || null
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
