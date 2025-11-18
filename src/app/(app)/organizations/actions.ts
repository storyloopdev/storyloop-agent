'use server'

import { z } from 'zod'
import { publicAction, authAction, authActionWithOrg, adminAction } from '@/lib/actions'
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
  setCurrentOnboardingStep,
} from '@/lib/db/queries/organizations'
import {
  createInvitation,
  findInvitationByToken,
  listInvitationsByOrganization,
  revokeInvitation,
  acceptInvitation as acceptInvitationQuery,
  isInvitationValid,
  findPendingInvitationsByEmail,
} from '@/lib/db/queries/invitations'
import { InvitationStatus } from '@/lib/types/invitation'
import { findUserByEmail } from '@/lib/db/queries/users'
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
 * Authenticated action (does NOT require existing org context - allows recovery)
 */
const SwitchOrganizationSchema = z.object({
  organizationId: z.string(),
})

export const switchOrganization = authAction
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

// ============================================================================
// INVITATION ACTIONS
// ============================================================================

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
        throw new Error(`${data.email} is already a member of this organization`)
      }
    }

    // Check for existing pending invitation
    const pendingInvitations = await findPendingInvitationsByEmail(data.email)
    const existingInvitation = pendingInvitations.find(
      (inv) => inv.organization_id === ctx.organizationId
    )

    if (existingInvitation) {
      throw new Error(
        `An invitation has already been sent to ${data.email}. Please wait for it to expire or revoke it first.`
      )
    }

    // Create invitation
    const invitation = await createInvitation({
      organizationId: ctx.organizationId,
      email: data.email,
      role: data.role,
      invitedBy: ctx.userId,
    })

    // Send invitation email
    let emailSent = false
    let emailError: string | null = null

    try {
      const { emailService } = await import('@/shared/services/email')
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
      const inviteLink = `${appUrl}/invitations/${invitation.token}`

      const { createLogger } = await import('@/lib/logger')
      const logger = createLogger({ module: 'invitations' })

      logger.debug('Sending invitation email', {
        to: invitation.email,
        inviteLink: inviteLink.substring(0, 50) + '...',
        appUrl,
      })

      await emailService.sendInvitationEmail({
        to: invitation.email,
        name: invitation.email.split('@')[0], // Fallback to email prefix
        inviteLink,
      })

      emailSent = true
      logger.debug('Invitation email sent successfully', { to: invitation.email })
    } catch (error) {
      // Log error but don't fail the invitation creation
      const { createLogger } = await import('@/lib/logger')
      const logger = createLogger({ module: 'invitations' })

      emailError = error instanceof Error ? error.message : 'Unknown email error'
      logger.error('Failed to send invitation email', {
        error: emailError,
        to: invitation.email
      })

      // Still continue - admin can manually share link
    }

    return {
      success: true,
      invitation: {
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        status: invitation.status,
        token: invitation.token,
        createdAt: invitation.created_at,
        expiresAt: invitation.expires_at,
        invitedAt: invitation.invited_at,
      },
      emailSent,
      emailError,
    }
  })

/**
 * List invitations for current organization
 * Admin-only action
 */
const ListInvitationsSchema = z.object({
  status: z.enum(['ALL', 'PENDING', 'ACCEPTED', 'EXPIRED', 'CANCELLED']).optional().default('PENDING'),
})

export const listInvitations = adminAction
  .schema(ListInvitationsSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    const options = data.status === 'ALL'
      ? { limit: 1000 }
      : { status: data.status as any, limit: 100 }

    const invitations = await listInvitationsByOrganization(ctx.organizationId, options)

    // Mark expired invitations for better UI display
    const now = new Date()
    const invitationsWithExpiry = invitations.map((inv) => {
      const isExpired = new Date(inv.expires_at) < now && inv.status === InvitationStatus.PENDING
      return {
        id: inv.id,
        email: inv.email,
        role: inv.role,
        status: isExpired ? InvitationStatus.EXPIRED : inv.status,
        token: inv.status === InvitationStatus.PENDING && !isExpired ? inv.token : undefined,
        createdAt: inv.created_at,
        expiresAt: inv.expires_at,
        acceptedAt: inv.accepted_at,
        acceptedBy: inv.accepted_by,
      }
    })

    return {
      invitations: invitationsWithExpiry,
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

export const getInvitation = publicAction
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

    // Use admin client to bypass RLS for public invitation preview
    const { createSupabaseAdminClient } = await import('@/lib/supabase/server')
    const adminSupabase = createSupabaseAdminClient()

    const { data: organization, error } = await adminSupabase
      .from('organizations')
      .select('id, name, slug')
      .eq('id', invitation.organization_id)
      .single()

    if (error || !organization) {
      throw new Error('Organization not found')
    }

    // Optionally check if current user is authenticated and already a member
    const { createServerSupabaseClient } = await import('@/lib/supabase/server')
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    let existingRole = null
    if (user) {
      existingRole = await getUserRoleInOrganization(user.id, invitation.organization_id)
    }

    return {
      invitation: {
        email: invitation.email,
        role: invitation.role,
        expiresAt: invitation.expires_at,
        status: invitation.status,
      },
      organization: {
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
      },
      currentUser: {
        isAlreadyMember: !!existingRole,
        currentRole: existingRole,
      },
    }
  })

/**
 * Resend invitation email
 * Admin action
 */
const ResendInvitationSchema = z.object({
  invitationId: z.string(),
})

export const resendInvitation = adminAction
  .schema(ResendInvitationSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Find the invitation
    const invitation = await listInvitationsByOrganization(ctx.organizationId, { limit: 1000 })
    const invitationToResend = invitation.find(inv => inv.id === data.invitationId)

    if (!invitationToResend) {
      throw new Error('Invitation not found')
    }

    if (invitationToResend.status !== InvitationStatus.PENDING) {
      throw new Error('Can only resend pending invitations')
    }

    // Check if expired
    if (new Date(invitationToResend.expires_at) < new Date()) {
      throw new Error('Cannot resend expired invitation. Please revoke and create a new one.')
    }

    const organization = await findOrganizationById(ctx.organizationId)
    if (!organization) {
      throw new Error('Organization not found')
    }

    // Try to send email
    let emailSent = false
    let emailError: string | null = null

    try {
      const { emailService } = await import('@/shared/services/email')
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
      const inviteLink = `${appUrl}/invitations/${invitationToResend.token}`

      await emailService.sendInvitationEmail({
        to: invitationToResend.email,
        name: invitationToResend.email.split('@')[0], // Fallback to email prefix
        inviteLink,
      })

      emailSent = true
    } catch (error) {
      emailError = error instanceof Error ? error.message : 'Failed to send email'
    }

    return {
      success: true,
      emailSent,
      emailError,
      message: emailSent ? 'Invitation resent successfully' : 'Failed to resend invitation email',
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

    // Set organization as current context
    await setCurrentOrganizationId(invitation.organization_id)

    // Clear pending invitation cookie
    const { clearPendingInvitation } = await import('@/lib/invitation/context')
    await clearPendingInvitation()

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

// ============================================================================
// ONBOARDING ACTIONS
// ============================================================================

/**
 * Update current onboarding step for organization
 * Authenticated action - persists wizard progress across refreshes
 */
const UpdateOnboardingStepSchema = z.object({
  organizationId: z.string(),
  stepId: z.string().nullable(),
})

export const updateOnboardingStep = authAction
  .schema(UpdateOnboardingStepSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Verify user is a member of this organization
    const role = await getUserRoleInOrganization(ctx.userId, data.organizationId)
    if (!role) {
      throw new Error('You are not a member of this organization')
    }

    // Update current onboarding step
    await setCurrentOnboardingStep(data.organizationId, data.stepId)

    return {
      success: true,
    }
  })
