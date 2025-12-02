'use server'

import { z } from 'zod'
import { publicAction, authAction, authActionWithWorkspace, adminAction } from '@/lib/actions'
import {
  MIN_WORKSPACE_NAME_LENGTH,
  MAX_WORKSPACE_NAME_LENGTH,
} from '@/lib/constants'
import {
  createWorkspace,
  listUserWorkspaces,
  updateWorkspace,
  addWorkspaceMember,
  removeWorkspaceMember,
  updateMemberRole,
  listWorkspaceMembers,
  getUserRoleInWorkspace,
  countWorkspaceMembers,
  generateUniqueSlug,
  findWorkspaceById,
} from '@/lib/db/queries/workspaces'
import { setCurrentOnboardingStep } from '@/lib/db/queries/onboarding'
import {
  createInvitation,
  findInvitationByToken,
  listInvitationsByWorkspace,
  revokeInvitation,
  acceptInvitation as acceptInvitationQuery,
  isInvitationValid,
  findPendingInvitationsByEmail,
} from '@/lib/db/queries/invitations'
import { InvitationStatus } from '@/lib/types/invitation'
import { findUserByEmail } from '@/lib/db/queries/users'
import { setCurrentWorkspaceId } from '@/lib/workspace/context'

/**
 * Create a new workspace
 * Authenticated action - any user can create an workspace
 */
const CreateWorkspaceSchema = z.object({
  name: z.string()
    .min(MIN_WORKSPACE_NAME_LENGTH, `workspace name must be at least ${MIN_WORKSPACE_NAME_LENGTH} characters`)
    .max(MAX_WORKSPACE_NAME_LENGTH),
})

export const createWorkspaceAction = authAction
  .schema(CreateWorkspaceSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Generate unique slug from name
    const slug = await generateUniqueSlug(data.name)

    // Create workspace
    const workspace = await createWorkspace({
      name: data.name,
      slug,
      ownerId: ctx.userId,
    })

    // Add creator as OWNER
    await addWorkspaceMember({
      workspaceId: workspace.id,
      userId: ctx.userId,
      role: 'OWNER',
    })

    // Set as current workspace
    await setCurrentWorkspaceId(workspace.id)

    return {
      success: true,
      workspace: {
        id: workspace.id,
        name: workspace.name,
        slug: workspace.slug,
      },
    }
  })

/**
 * List all workspaces for current user
 * Authenticated action (no workspace context required - used in layout)
 */
export const listMyWorkspaces = authAction.action(async ({ ctx }) => {
  const workspaces = await listUserWorkspaces(ctx.userId)

  return {
    workspaces: workspaces.map((workspace) => ({
      id: workspace.id,
      name: workspace.name,
      slug: workspace.slug,
      role: workspace.role,
      createdAt: workspace.created_at,
    })),
  }
})

/**
 * Switch to a different workspace
 * Authenticated action (does NOT require existing workspace context - allows recovery)
 */
const SwitchWorkspaceSchema = z.object({
  workspaceId: z.string(),
})

export const switchWorkspace = authAction
  .schema(SwitchWorkspaceSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Verify user is a member of this workspace
    const role = await getUserRoleInWorkspace(ctx.userId, data.workspaceId)
    if (!role) {
      throw new Error('You are not a member of this workspace')
    }

    // Set as current workspace
    await setCurrentWorkspaceId(data.workspaceId)

    const workspace = await findWorkspaceById(data.workspaceId)

    return {
      success: true,
      workspace: {
        id: workspace!.id,
        name: workspace!.name,
        slug: workspace!.slug,
      },
    }
  })

/**
 * Update workspace details
 * Requires ADMIN or OWNER role
 *
 * Uses action() with a form-compatible wrapper for useActionState.
 * The wrapper extracts FormData and calls the safe action.
 */
const updateWorkspaceSchema = z.object({
  name: z.string().min(MIN_WORKSPACE_NAME_LENGTH).max(MAX_WORKSPACE_NAME_LENGTH),
})

/** State shape for useActionState */
export type UpdateWorkspaceState = {
  success: boolean
  message?: string
  name?: string
}

const updateWorkspaceActionBase = authActionWithWorkspace
  .schema(updateWorkspaceSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Check if user is admin or owner
    const role = await getUserRoleInWorkspace(ctx.userId, ctx.workspaceId)
    if (role !== 'ADMIN' && role !== 'OWNER') {
      throw new Error('Only admins and owners can update workspace details')
    }

    // Generate new slug if name is changing
    const slug = await generateUniqueSlug(data.name)

    const workspace = await updateWorkspace(ctx.workspaceId, {
      name: data.name,
      slug,
    })

    return {
      success: true,
      message: 'Workspace updated',
      name: workspace.name,
    }
  })

/**
 * Form action wrapper for useActionState
 * Extracts name from FormData and calls the safe action
 */
export async function updateWorkspaceAction(
  _prevState: UpdateWorkspaceState,
  formData: FormData
): Promise<UpdateWorkspaceState> {
  const name = formData.get('name')

  if (typeof name !== 'string' || !name.trim()) {
    return { success: false, message: 'Name is required' }
  }

  const result = await updateWorkspaceActionBase({ name: name.trim() })

  if (result?.serverError) {
    return { success: false, message: result.serverError }
  }

  if (result?.validationErrors?.name?._errors?.[0]) {
    return { success: false, message: result.validationErrors.name._errors[0] }
  }

  if (result?.data) {
    return {
      success: true,
      message: result.data.message,
      name: result.data.name,
    }
  }

  return { success: false, message: 'An unexpected error occurred' }
}

/**
 * List members of current workspace
 * Authenticated action (all members can see member list)
 */
export const listMembers = authActionWithWorkspace.action(async ({ ctx }) => {
  const members = await listWorkspaceMembers(ctx.workspaceId)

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

export const updateMemberRoleAction = authActionWithWorkspace
  .schema(UpdateMemberRoleSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Check if current user is admin or owner
    const currentUserRole = await getUserRoleInWorkspace(ctx.userId, ctx.workspaceId)
    if (currentUserRole !== 'ADMIN' && currentUserRole !== 'OWNER') {
      throw new Error('Only admins and owners can update member roles')
    }

    // Prevent changing your own role
    if (data.userId === ctx.userId) {
      throw new Error('You cannot change your own role')
    }

    // Prevent changing owner role
    const targetUserRole = await getUserRoleInWorkspace(data.userId, ctx.workspaceId)
    if (targetUserRole === 'OWNER') {
      throw new Error('Cannot change the role of an owner')
    }

    await updateMemberRole(ctx.workspaceId, data.userId, data.role)

    return {
      success: true,
      message: 'Member role updated successfully',
    }
  })

/**
 * Remove member from workspace
 * Requires ADMIN or OWNER role
 */
const RemoveMemberSchema = z.object({
  userId: z.string(),
})

export const removeMemberAction = authActionWithWorkspace
  .schema(RemoveMemberSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Check if current user is admin or owner
    const currentUserRole = await getUserRoleInWorkspace(ctx.userId, ctx.workspaceId)
    if (currentUserRole !== 'ADMIN' && currentUserRole !== 'OWNER') {
      throw new Error('Only admins and owners can remove members')
    }

    // Prevent removing yourself
    if (data.userId === ctx.userId) {
      throw new Error('You cannot remove yourself from the workspace')
    }

    // Prevent removing owner
    const targetUserRole = await getUserRoleInWorkspace(data.userId, ctx.workspaceId)
    if (targetUserRole === 'OWNER') {
      throw new Error('Cannot remove an owner from the workspace')
    }

    await removeWorkspaceMember(ctx.workspaceId, data.userId)

    return {
      success: true,
      message: 'Member removed successfully',
    }
  })

/**
 * Leave workspace
 * Authenticated action
 */
export const leaveWorkspace = authActionWithWorkspace.action(async ({ ctx }) => {
  const { WorkspacePermissions } = await import('@/lib/permissions')

  // Check user's role
  const role = await getUserRoleInWorkspace(ctx.userId, ctx.workspaceId)
  if (WorkspacePermissions.isOwner(role)) {
    // Check if there are other members
    const memberCount = await countWorkspaceMembers(ctx.workspaceId)
    if (memberCount > 1) {
      throw new Error('You must transfer ownership before leaving the workspace')
    }
    // If owner is the only member, they can leave (workspace will be deleted by cascade)
  }

  await removeWorkspaceMember(ctx.workspaceId, ctx.userId)

  // Get user's other workspaces to switch to
  const workspaces = await listUserWorkspaces(ctx.userId)
  if (workspaces.length > 0) {
    await setCurrentWorkspaceId(workspaces[0].id)
  }

  return {
    success: true,
    message: 'You have left the workspace',
  }
})

// ============================================================================
// INVITATION ACTIONS
// ============================================================================

/**
 * Invite a user to an workspace
 * Admin-only action
 */
const InviteUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['MEMBER', 'ADMIN']),
})

const inviteUserBase = adminAction
  .schema(InviteUserSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Check if user is already a member
    const existingUser = await findUserByEmail(data.email)
    if (existingUser) {
      const existingRole = await getUserRoleInWorkspace(existingUser.id, ctx.workspaceId)
      if (existingRole) {
        throw new Error(`${data.email} is already a member of this workspace`)
      }
    }

    // Check for existing pending invitation
    const pendingInvitations = await findPendingInvitationsByEmail(data.email)
    const existingInvitation = pendingInvitations.find(
      (inv) => inv.workspace_id === ctx.workspaceId
    )

    if (existingInvitation) {
      throw new Error(
        `An invitation has already been sent to ${data.email}. Please wait for it to expire or revoke it first.`
      )
    }

    // Create invitation
    const invitation = await createInvitation({
      workspaceId: ctx.workspaceId,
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

/** State shape for inviteUser form action */
export type InviteUserState = {
  success: boolean
  message?: string
  invitation?: {
    id: string
    email: string
    role: string
    token: string
  }
  emailSent?: boolean
  emailError?: string | null
}

/**
 * Form action wrapper for useActionState
 * Extracts form data and calls the safe action
 */
export async function inviteUser(
  _prevState: InviteUserState,
  formData: FormData
): Promise<InviteUserState> {
  const email = formData.get('email')
  const role = formData.get('role')

  if (typeof email !== 'string' || !email.trim()) {
    return { success: false, message: 'Email is required' }
  }

  if (typeof role !== 'string' || (role !== 'MEMBER' && role !== 'ADMIN')) {
    return { success: false, message: 'Valid role is required' }
  }

  const result = await inviteUserBase({
    email: email.trim(),
    role: role as 'MEMBER' | 'ADMIN',
  })

  if (result?.serverError) {
    return { success: false, message: result.serverError }
  }

  if (result?.validationErrors) {
    const firstError =
      result.validationErrors.email?._errors?.[0] ||
      result.validationErrors.role?._errors?.[0]
    return { success: false, message: firstError || 'Validation failed' }
  }

  if (result?.data?.success) {
    return {
      success: true,
      invitation: result.data.invitation
        ? {
            id: result.data.invitation.id,
            email: result.data.invitation.email,
            role: result.data.invitation.role,
            token: result.data.invitation.token,
          }
        : undefined,
      emailSent: result.data.emailSent,
      emailError: result.data.emailError,
    }
  }

  return { success: false, message: 'An unexpected error occurred' }
}

/**
 * List invitations for current workspace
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
      : { status: data.status as InvitationStatus, limit: 100 }

    const invitations = await listInvitationsByWorkspace(ctx.workspaceId, options)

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
    await revokeInvitation(data.invitationId, ctx.workspaceId)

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

    const { data: workspace, error } = await adminSupabase
      .from('workspaces')
      .select('id, name, slug')
      .eq('id', invitation.workspace_id)
      .single()

    if (error || !workspace) {
      throw new Error('workspace not found')
    }

    // Optionally check if current user is authenticated and already a member
    const { createServerSupabaseClient } = await import('@/lib/supabase/server')
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    let existingRole = null
    if (user) {
      existingRole = await getUserRoleInWorkspace(user.id, invitation.workspace_id)
    }

    return {
      invitation: {
        email: invitation.email,
        role: invitation.role,
        expiresAt: invitation.expires_at,
        status: invitation.status,
      },
      workspace: {
        id: workspace.id,
        name: workspace.name,
        slug: workspace.slug,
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
    const invitation = await listInvitationsByWorkspace(ctx.workspaceId, { limit: 1000 })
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

    const workspace = await findWorkspaceById(ctx.workspaceId)
    if (!workspace) {
      throw new Error('workspace not found')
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
    const existingRole = await getUserRoleInWorkspace(ctx.userId, invitation.workspace_id)
    if (existingRole) {
      throw new Error('You are already a member of this workspace')
    }

    // Accept invitation
    await acceptInvitationQuery(data.token, ctx.userId)

    // Add user to workspace
    await addWorkspaceMember({
      workspaceId: invitation.workspace_id,
      userId: ctx.userId,
      role: invitation.role as 'MEMBER' | 'ADMIN' | 'OWNER',
    })

    // Set workspace as current context
    await setCurrentWorkspaceId(invitation.workspace_id)

    // Clear pending invitation cookie
    const { clearPendingInvitation } = await import('@/lib/invitation/context')
    await clearPendingInvitation()

    const workspace = await findWorkspaceById(invitation.workspace_id)

    return {
      success: true,
      workspace: {
        id: workspace!.id,
        name: workspace!.name,
        slug: workspace!.slug,
      },
    }
  })

// ============================================================================
// ONBOARDING ACTIONS
// ============================================================================

/**
 * Update current onboarding step for workspace
 * Authenticated action - persists wizard progress across refreshes
 */
const UpdateOnboardingStepSchema = z.object({
  workspaceId: z.string(),
  stepId: z.string().nullable(),
})

export const updateOnboardingStep = authAction
  .schema(UpdateOnboardingStepSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Verify user is a member of this workspace
    const role = await getUserRoleInWorkspace(ctx.userId, data.workspaceId)
    if (!role) {
      throw new Error('You are not a member of this workspace')
    }

    // Update current onboarding step
    await setCurrentOnboardingStep(data.workspaceId, data.stepId)

    return {
      success: true,
    }
  })
