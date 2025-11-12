'use server'

import { z } from 'zod'
import { adminAction, authAction } from '@/lib/actions'
import {
  createInvitation,
  findInvitationByToken,
  listInvitationsByOrganization,
  revokeInvitation,
  acceptInvitation as acceptInvitationQuery,
  isInvitationValid,
} from '@/lib/db/queries/invitations'
import {
  addOrganizationMember,
  getUserRoleInOrganization,
  findOrganizationById,
} from '@/lib/db/queries/organizations'
import { findUserByEmail } from '@/lib/db/queries/users'

/**
 * Invite a user to an organization
 * Admin-only action
 */
const InviteUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['MEMBER', 'ADMIN']),
})

export const inviteUser = adminAction
  .schema(InviteUserSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Check if user is already a member
    const existingUser = await findUserByEmail(data.email)
    if (existingUser) {
      const existingRole = await getUserRoleInOrganization(existingUser.id, ctx.organizationId)
      if (existingRole) {
        throw new Error('User is already a member of this organization')
      }
    }

    // Check for existing pending invitation
    const { default: invitationsQuery } = await import('@/lib/db/queries/invitations')
    const pendingInvitations = await invitationsQuery.findPendingInvitationsByEmail(data.email)
    const existingInvitation = pendingInvitations.find(
      (inv) => inv.organization_id === ctx.organizationId
    )

    if (existingInvitation) {
      throw new Error('An invitation has already been sent to this email')
    }

    // Create invitation
    const invitation = await createInvitation({
      organizationId: ctx.organizationId,
      email: data.email,
      role: data.role,
      invitedBy: ctx.userId,
    })

    // TODO: Send invitation email
    // await sendInvitationEmail(invitation)

    return {
      success: true,
      invitation: {
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        expiresAt: invitation.expires_at,
      },
    }
  })

/**
 * List invitations for current organization
 * Admin-only action
 */
const ListInvitationsSchema = z.object({
  status: z.enum(['PENDING', 'ACCEPTED', 'EXPIRED']).optional(),
})

export const listInvitations = adminAction
  .schema(ListInvitationsSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    const invitations = await listInvitationsByOrganization(ctx.organizationId, {
      status: data.status,
      limit: 50,
    })

    return {
      invitations: invitations.map((inv) => ({
        id: inv.id,
        email: inv.email,
        role: inv.role,
        status: inv.status,
        createdAt: inv.created_at,
        expiresAt: inv.expires_at,
        acceptedAt: inv.accepted_at,
      })),
    }
  })

/**
 * Revoke an invitation
 * Admin-only action
 */
const RevokeInvitationSchema = z.object({
  invitationId: z.string(),
})

export const revokeInvitationAction = adminAction
  .schema(RevokeInvitationSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    await revokeInvitation(data.invitationId, ctx.organizationId)

    return {
      success: true,
      message: 'Invitation revoked successfully',
    }
  })

/**
 * Get invitation details by token (public - no auth required)
 */
const GetInvitationSchema = z.object({
  token: z.string(),
})

export const getInvitation = authAction
  .schema(GetInvitationSchema)
  .action(async ({ parsedInput: data }) => {
    const valid = await isInvitationValid(data.token)
    if (!valid) {
      throw new Error('Invalid or expired invitation')
    }

    const invitation = await findInvitationByToken(data.token)
    if (!invitation) {
      throw new Error('Invitation not found')
    }

    const organization = await findOrganizationById(invitation.organization_id)
    if (!organization) {
      throw new Error('Organization not found')
    }

    return {
      invitation: {
        email: invitation.email,
        role: invitation.role,
        expiresAt: invitation.expires_at,
      },
      organization: {
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
      },
    }
  })

/**
 * Accept an invitation
 * Authenticated action
 */
const AcceptInvitationSchema = z.object({
  token: z.string(),
})

export const acceptInvitation = authAction
  .schema(AcceptInvitationSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Validate invitation
    const valid = await isInvitationValid(data.token)
    if (!valid) {
      throw new Error('Invalid or expired invitation')
    }

    const invitation = await findInvitationByToken(data.token)
    if (!invitation) {
      throw new Error('Invitation not found')
    }

    // Check if user's email matches invitation
    if (ctx.user.email.toLowerCase() !== invitation.email.toLowerCase()) {
      throw new Error('This invitation was sent to a different email address')
    }

    // Check if user is already a member
    const existingRole = await getUserRoleInOrganization(ctx.userId, invitation.organization_id)
    if (existingRole) {
      throw new Error('You are already a member of this organization')
    }

    // Accept invitation
    await acceptInvitationQuery(data.token, ctx.userId)

    // Add user to organization
    await addOrganizationMember({
      organizationId: invitation.organization_id,
      userId: ctx.userId,
      role: invitation.role as 'MEMBER' | 'ADMIN' | 'OWNER',
    })

    const organization = await findOrganizationById(invitation.organization_id)

    return {
      success: true,
      organization: {
        id: organization!.id,
        name: organization!.name,
        slug: organization!.slug,
      },
    }
  })
