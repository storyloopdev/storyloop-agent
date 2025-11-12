'use server'

import { z } from 'zod'
import { redirect } from 'next/navigation'

import { publicAction } from '@/lib/actions'
import { createSupabaseAdminClient } from '@/lib/supabase/server'
import { countUsers } from '@/lib/db/queries/users'

/**
 * Registration schema for first admin account
 * Validates user input for creating the initial administrator
 */
const RegisterSchema = z
  .object({
    username: z
      .string()
      .min(3, 'Username must be at least 3 characters')
      .max(50, 'Username must be less than 50 characters')
      .regex(/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, underscores, and hyphens')
      .trim()
      .toLowerCase(),
    email: z
      .string()
      .email('Please enter a valid email address')
      .min(3, 'Email must be at least 3 characters')
      .max(100, 'Email must be less than 100 characters')
      .trim()
      .toLowerCase(),
    name: z
      .string()
      .min(2, 'Name must be at least 2 characters')
      .max(100, 'Name must be less than 100 characters')
      .trim(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password must be less than 72 characters'),
    passwordConfirm: z.string(),
  })
  .refine(data => data.password === data.passwordConfirm, {
    message: 'Passwords do not match',
    path: ['passwordConfirm'],
  })

/**
 * Registers the first administrator user
 * - Only works when no users exist (first-run setup)
 * - Creates user in Supabase Auth with ADMIN role in metadata
 */
export const register = publicAction.schema(RegisterSchema).action(async ({ parsedInput: data }) => {
  // Verify this is the first user
  const userCount = await countUsers()
  if (userCount > 0) {
    throw new Error('Registration is disabled after the first administrator account is created.')
  }

  // Create user in Supabase Auth using Admin API
  const supabase = createSupabaseAdminClient()

  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: data.email,
    password: data.password,
    email_confirm: true, // Auto-confirm email for first admin
    user_metadata: {
      role: 'ADMIN',
      name: data.name,
      username: data.username,
    },
  })

  if (authError || !authData.user) {
    console.error('Supabase user creation error:', authError)
    throw new Error(authError?.message || 'Failed to create user in Supabase Auth')
  }

  return {
    success: true,
    user: {
      id: authData.user.id,
      email: authData.user.email!,
      name: data.name,
      username: data.username,
    },
  }
})
