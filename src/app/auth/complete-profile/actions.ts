'use server'

import { z } from 'zod'
import { authActionNoOrg } from '@/lib/actions'
import { createSupabaseAdminClient } from '@/lib/supabase/server'
import {
  listUserOrganizations,
  addOrganizationMember,
  createOrganization,
  generateUniqueSlug,
} from '@/lib/db/queries/organizations'
import { setCurrentOrganizationId } from '@/lib/organization/context'

const CompleteProfileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(50)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, underscores, and hyphens')
    .toLowerCase(),
})

export const completeProfile = authActionNoOrg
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
      // User has no organization - try to find the first/default organization or create one
      const { data: existingOrgs } = await supabase
        .from('organizations')
        .select('id')
        .order('created_at', { ascending: true })
        .limit(1)

      let organizationId: string

      if (existingOrgs && existingOrgs.length > 0) {
        // Join the first/default organization as MEMBER
        organizationId = existingOrgs[0].id
        await addOrganizationMember({
          organizationId,
          userId: ctx.userId,
          role: 'MEMBER',
        })
      } else {
        // No organizations exist - create one (user becomes OWNER)
        const orgName = `${data.name}'s Workspace`
        const slug = await generateUniqueSlug(orgName)

        const organization = await createOrganization({
          name: orgName,
          slug,
          ownerId: ctx.userId,
        })

        organizationId = organization.id

        await addOrganizationMember({
          organizationId,
          userId: ctx.userId,
          role: 'OWNER',
        })
      }

      // Set as current organization
      await setCurrentOrganizationId(organizationId)
    }

    return { success: true }
  })
