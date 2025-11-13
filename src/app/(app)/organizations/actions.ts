'use server'

import { z } from 'zod'
import { authAction, authActionWithOrg } from '@/lib/actions'
import {
  createOrganization,
  listUserOrganizations,
  updateOrganization,
  addOrganizationMember,
  removeOrganizationMember,
  updateMemberRole,
  listOrganizationMembers,
  getUserRoleInOrganization,
  countOrganizationMembers,
  generateUniqueSlug,
  findOrganizationById,
} from '@/lib/db/queries/organizations'
import { setCurrentOrganizationId } from '@/lib/organization/context'

/**
 * Create a new organization
 * Authenticated action - any user can create an organization
 */
const CreateOrganizationSchema = z.object({
  name: z.string().min(2, 'Organization name must be at least 2 characters').max(100),
})

export const createOrganizationAction = authAction
  .schema(CreateOrganizationSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Generate unique slug from name
    const slug = await generateUniqueSlug(data.name)

    // Create organization
    const organization = await createOrganization({
      name: data.name,
      slug,
      ownerId: ctx.userId,
    })

    // Add creator as OWNER
    await addOrganizationMember({
      organizationId: organization.id,
      userId: ctx.userId,
      role: 'OWNER',
    })

    // Set as current organization
    await setCurrentOrganizationId(organization.id)

    return {
      success: true,
      organization: {
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
      },
    }
  })

/**
 * List all organizations for current user
 * Authenticated action (no org context required - used in layout)
 */
export const listMyOrganizations = authAction.action(async ({ ctx }) => {
  const organizations = await listUserOrganizations(ctx.userId)

  return {
    organizations: organizations.map((org) => ({
      id: org.id,
      name: org.name,
      slug: org.slug,
      role: org.role,
      createdAt: org.created_at,
    })),
  }
})

/**
 * Switch to a different organization
 * Authenticated action
 */
const SwitchOrganizationSchema = z.object({
  organizationId: z.string(),
})

export const switchOrganization = authActionWithOrg
  .schema(SwitchOrganizationSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Verify user is a member of this organization
    const role = await getUserRoleInOrganization(ctx.userId, data.organizationId)
    if (!role) {
      throw new Error('You are not a member of this organization')
    }

    // Set as current organization
    await setCurrentOrganizationId(data.organizationId)

    const organization = await findOrganizationById(data.organizationId)

    return {
      success: true,
      organization: {
        id: organization!.id,
        name: organization!.name,
        slug: organization!.slug,
      },
    }
  })

/**
 * Update organization details
 * Requires ADMIN or OWNER role
 */
const UpdateOrganizationSchema = z.object({
  name: z.string().min(2).max(100).optional(),
})

export const updateOrganizationAction = authActionWithOrg
  .schema(UpdateOrganizationSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Check if user is admin or owner
    const role = await getUserRoleInOrganization(ctx.userId, ctx.organizationId)
    if (role !== 'ADMIN' && role !== 'OWNER') {
      throw new Error('Only admins and owners can update organization details')
    }

    // Generate new slug if name is changing
    let slug: string | undefined
    if (data.name) {
      slug = await generateUniqueSlug(data.name)
    }

    const organization = await updateOrganization(ctx.organizationId, {
      name: data.name,
      slug,
    })

    return {
      success: true,
      organization: {
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
      },
    }
  })

/**
 * List members of current organization
 * Authenticated action (all members can see member list)
 */
export const listMembers = authActionWithOrg.action(async ({ ctx }) => {
  const members = await listOrganizationMembers(ctx.organizationId)

  return {
    members: members.map((member) => ({
      userId: member.userId,
      email: member.email,
      name: member.name,
      role: member.role,
      joinedAt: member.joinedAt,
    })),
  }
})

/**
 * Update member role
 * Requires ADMIN or OWNER role
 */
const UpdateMemberRoleSchema = z.object({
  userId: z.string(),
  role: z.enum(['MEMBER', 'ADMIN']),
})

export const updateMemberRoleAction = authActionWithOrg
  .schema(UpdateMemberRoleSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Check if current user is admin or owner
    const currentUserRole = await getUserRoleInOrganization(ctx.userId, ctx.organizationId)
    if (currentUserRole !== 'ADMIN' && currentUserRole !== 'OWNER') {
      throw new Error('Only admins and owners can update member roles')
    }

    // Prevent changing your own role
    if (data.userId === ctx.userId) {
      throw new Error('You cannot change your own role')
    }

    // Prevent changing owner role
    const targetUserRole = await getUserRoleInOrganization(data.userId, ctx.organizationId)
    if (targetUserRole === 'OWNER') {
      throw new Error('Cannot change the role of an owner')
    }

    await updateMemberRole(ctx.organizationId, data.userId, data.role)

    return {
      success: true,
      message: 'Member role updated successfully',
    }
  })

/**
 * Remove member from organization
 * Requires ADMIN or OWNER role
 */
const RemoveMemberSchema = z.object({
  userId: z.string(),
})

export const removeMemberAction = authActionWithOrg
  .schema(RemoveMemberSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Check if current user is admin or owner
    const currentUserRole = await getUserRoleInOrganization(ctx.userId, ctx.organizationId)
    if (currentUserRole !== 'ADMIN' && currentUserRole !== 'OWNER') {
      throw new Error('Only admins and owners can remove members')
    }

    // Prevent removing yourself
    if (data.userId === ctx.userId) {
      throw new Error('You cannot remove yourself from the organization')
    }

    // Prevent removing owner
    const targetUserRole = await getUserRoleInOrganization(data.userId, ctx.organizationId)
    if (targetUserRole === 'OWNER') {
      throw new Error('Cannot remove an owner from the organization')
    }

    await removeOrganizationMember(ctx.organizationId, data.userId)

    return {
      success: true,
      message: 'Member removed successfully',
    }
  })

/**
 * Leave organization
 * Authenticated action
 */
export const leaveOrganization = authActionWithOrg.action(async ({ ctx }) => {
  const { OrgPermissions } = await import('@/lib/permissions')

  // Check user's role
  const role = await getUserRoleInOrganization(ctx.userId, ctx.organizationId)
  if (OrgPermissions.isOwner(role)) {
    // Check if there are other members
    const memberCount = await countOrganizationMembers(ctx.organizationId)
    if (memberCount > 1) {
      throw new Error('You must transfer ownership before leaving the organization')
    }
    // If owner is the only member, they can leave (organization will be deleted by cascade)
  }

  await removeOrganizationMember(ctx.organizationId, ctx.userId)

  // Get user's other organizations to switch to
  const organizations = await listUserOrganizations(ctx.userId)
  if (organizations.length > 0) {
    await setCurrentOrganizationId(organizations[0].id)
  }

  return {
    success: true,
    message: 'You have left the organization',
  }
})
