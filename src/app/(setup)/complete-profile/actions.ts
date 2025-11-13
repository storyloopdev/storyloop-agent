'use server'

import { z } from 'zod'
import { authAction } from '@/lib/actions'
import { createSupabaseAdminClient } from '@/lib/supabase/server'
import {
  listUserOrganizations,
  addOrganizationMember,
  createOrganization,
  generateUniqueSlug,
} from '@/lib/db/queries/organizations'
import { setCurrentOrganizationId } from '@/lib/organization/context'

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
        role: ctx.user.role || 'USER', // Preserve existing role or default to USER
      },
    })

    if (error) {
      throw new Error(`Failed to update profile: ${error.message}`)
    }

    // Ensure user has an organization
    const userOrgs = await listUserOrganizations(ctx.userId)

    if (userOrgs.length === 0) {
      const orgName = `${data.name}'s Workspace`
      const slug = await generateUniqueSlug(orgName)

      const organization = await createOrganization({
        name: orgName,
        slug,
        ownerId: ctx.userId,
      })

      await addOrganizationMember({
        organizationId: organization.id,
        userId: ctx.userId,
        role: 'OWNER',
      })

      await setCurrentOrganizationId(organization.id)
    }

    return { success: true }
  })
