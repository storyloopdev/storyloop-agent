'use server'

import { z } from 'zod'
import { authAction } from '@/lib/actions'
import { createSupabaseAdminClient } from '@/lib/supabase/server'
import { findUserByUsername } from '@/lib/db/queries/users'

const CompleteProfileSchema = z.object({
  name: z
    .string({ message: 'Please enter your name' })
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be less than 100 characters'),
  username: z
    .string({ message: 'Please enter a username' })
    .min(3, 'Username must be at least 3 characters')
    .max(50, 'Username must be less than 50 characters')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, underscores, and hyphens')
    .toLowerCase(),
})

const completeProfileBase = authAction
  .schema(CompleteProfileSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    const supabase = createSupabaseAdminClient()

    // Check if username is taken (uses paginated lookup)
    const existing = await findUserByUsername(data.username)

    if (existing && existing.id !== ctx.userId) {
      throw new Error('Username already taken')
    }

    // Update user metadata with name and username
    const { error } = await supabase.auth.admin.updateUserById(ctx.userId, {
      user_metadata: {
        name: data.name,
        username: data.username,
        role: ctx.user.role || 'USER', // Preserve existing role or default to USER
      },
    })

    if (error) {
      throw new Error(`Failed to update profile: ${error.message}`)
    }

    // Check if user has workspace memberships (for redirect logic)
    const { listUserWorkspaces } = await import('@/lib/db/queries/workspaces')
    const userOrgs = await listUserWorkspaces(ctx.userId)
    const hasWorkspace = userOrgs.length > 0

    return {
      success: true,
      hasWorkspace,
    }
  })

/** State shape for completeProfile form action */
export type CompleteProfileState = {
  success: boolean
  message?: string
  hasWorkspace?: boolean
}

/**
 * Form action wrapper for useActionState
 * Extracts form data and calls the safe action
 */
export async function completeProfile(
  _prevState: CompleteProfileState,
  formData: FormData
): Promise<CompleteProfileState> {
  const name = formData.get('name')
  const username = formData.get('username')

  if (typeof name !== 'string' || !name.trim()) {
    return { success: false, message: 'Please enter your name' }
  }

  if (typeof username !== 'string' || !username.trim()) {
    return { success: false, message: 'Please enter a username' }
  }

  const result = await completeProfileBase({
    name: name.trim(),
    username: username.trim(),
  })

  if (result?.serverError) {
    return { success: false, message: result.serverError }
  }

  if (result?.validationErrors) {
    const firstError =
      result.validationErrors.name?._errors?.[0] ||
      result.validationErrors.username?._errors?.[0]
    return { success: false, message: firstError || 'Validation failed' }
  }

  if (result?.data?.success) {
    return {
      success: true,
      hasWorkspace: result.data.hasWorkspace,
    }
  }

  return { success: false, message: 'An unexpected error occurred' }
}

