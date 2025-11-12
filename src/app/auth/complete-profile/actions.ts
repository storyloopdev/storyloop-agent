'use server'

import { z } from 'zod'
import { authAction } from '@/lib/actions'
import { createSupabaseAdminClient } from '@/lib/supabase/server'

const CompleteProfileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(50)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, underscores, and hyphens')
    .toLowerCase(),
})

export const completeProfile = authAction
  .schema(CompleteProfileSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    const supabase = createSupabaseAdminClient()

    // Check if username is taken
    const { data: users } = await supabase.auth.admin.listUsers()
    const existing = users.users.find(
      (u) => u.user_metadata?.username === data.username && u.id !== ctx.userId
    )

    if (existing) {
      throw new Error('Username already taken')
    }

    // Update user metadata with name and username
    const { error } = await supabase.auth.admin.updateUserById(ctx.userId, {
      user_metadata: {
        name: data.name,
        username: data.username,
        role: ctx.user.user_metadata?.role || 'USER', // Preserve existing role or default to USER
      },
    })

    if (error) {
      throw new Error(`Failed to update profile: ${error.message}`)
    }

    return { success: true }
  })
