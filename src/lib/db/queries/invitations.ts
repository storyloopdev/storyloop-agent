import { createSupabaseAdminClient } from '@/lib/supabase/server'
import { createLogger } from '@/lib/logger'
import {
  InvitationStatus,
  isHistoricalStatus,
  INVITATION_EXPIRY_MS,
} from '@/lib/types/invitation'
import type { InvitationStatus as InvitationStatusType } from '@/lib/types/invitation'

const logger = createLogger({ module: 'invitations' })

// Re-export for backward compatibility
export { InvitationStatus, isHistoricalStatus, INVITATION_EXPIRY_MS }
export type { InvitationStatusType }

export interface Invitation {
  id: string
  workspace_id: string
  email: string
  role: 'MEMBER' | 'ADMIN' | 'OWNER'
  token: string
  status: InvitationStatus
  invited_by: string
  invited_at: string
  expires_at: string
  accepted_at: string | null
  accepted_by: string | null
  created_at: string
  updated_at: string
}

/**
 * Create a new workspace invitation
 */
export async function createInvitation(
  data: {
    workspaceId: string
    email: string
    role: 'MEMBER' | 'ADMIN' | 'OWNER'
    invitedBy: string
  }
): Promise<Invitation> {
  const supabase = createSupabaseAdminClient()

  // Normalize email to lowercase for consistency
  const normalizedEmail = data.email.toLowerCase().trim()

  logger.debug('Creating invitation', {
    workspaceId: data.workspaceId,
    email: normalizedEmail,
    role: data.role
  })

  const { data: invitation, error } = await supabase
    .from('workspace_invitations')
    .insert({
      workspace_id: data.workspaceId,
      email: normalizedEmail,
      role: data.role,
      invited_by: data.invitedBy,
      status: InvitationStatus.PENDING,
      token: generateInvitationToken(),
      expires_at: new Date(Date.now() + INVITATION_EXPIRY_MS).toISOString(),
    })
    .select('*')
    .single()

  if (error || !invitation) {
    throw new Error(`Failed to create invitation: ${error?.message || 'No data returned'}`)
  }

  return invitation as unknown as Invitation
}

/**
 * Find invitation by token
 */
export async function findInvitationByToken(token: string): Promise<Invitation | null> {
  const supabase = createSupabaseAdminClient()

  logger.debug('Finding invitation by token', { token: token.substring(0, 8) + '...' })

  const { data, error } = await supabase
    .from('workspace_invitations')
    .select('*')
    .eq('token', token)
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      logger.debug('Invitation not found', { token: token.substring(0, 8) + '...' })
      return null
    }
    logger.error('Failed to find invitation', { error: error.message })
    throw new Error(`Failed to find invitation: ${error.message}`)
  }

  if (!data) {
    return null
  }

  const invitation = data as unknown as Invitation
  logger.debug('Invitation found', { invitationId: invitation.id, status: invitation.status })
  return invitation
}

/**
 * Find pending invitations by email
 */
export async function findPendingInvitationsByEmail(email: string): Promise<Invitation[]> {
  const supabase = createSupabaseAdminClient()

  logger.debug('Finding pending invitations by email', { email })

  const { data, error } = await supabase
    .from('workspace_invitations')
    .select('*')
    .eq('email', email.toLowerCase())
    .eq('status', InvitationStatus.PENDING)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })

  if (error) {
    logger.error('Failed to find pending invitations', { error: error.message })
    throw new Error(`Failed to find invitations: ${error.message}`)
  }

  const invitations = (data || []) as unknown as Invitation[]
  logger.debug('Found pending invitations', { count: invitations.length })
  return invitations
}

/**
 * List invitations for a workspace
 */
export async function listInvitationsByWorkspace(
  workspaceId: string,
  options: {
    status?: InvitationStatus
    limit?: number
  } = {}
): Promise<Invitation[]> {
  const supabase = createSupabaseAdminClient()

  let query = supabase
    .from('workspace_invitations')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })

  if (options.status) {
    query = query.eq('status', options.status)
  }

  if (options.limit) {
    query = query.limit(options.limit)
  }

  const { data, error } = await query

  if (error) {
    throw new Error(`Failed to list invitations: ${error.message}`)
  }

  return (data || []) as unknown as Invitation[]
}

/**
 * Accept an invitation
 */
export async function acceptInvitation(token: string, userId: string): Promise<Invitation> {
  const supabase = createSupabaseAdminClient()

  logger.debug('Accepting invitation', { token: token.substring(0, 8) + '...', userId: userId.substring(0, 8) + '...' })

  const { data: invitation, error } = await supabase
    .from('workspace_invitations')
    .update({
      status: InvitationStatus.ACCEPTED,
      accepted_at: new Date().toISOString(),
      accepted_by: userId,
    })
    .eq('token', token)
    .eq('status', InvitationStatus.PENDING)
    .select()
    .single()

  if (error || !invitation) {
    logger.error('Failed to accept invitation', { error: error?.message })
    throw new Error(`Failed to accept invitation: ${error?.message || 'No data returned'}`)
  }

  const acceptedInvitation = invitation as unknown as Invitation
  logger.info('Invitation accepted successfully', { invitationId: acceptedInvitation.id })
  return acceptedInvitation
}

/**
 * Revoke/delete an invitation
 */
export async function revokeInvitation(invitationId: string, workspaceId: string): Promise<void> {
  const supabase = createSupabaseAdminClient()

  logger.debug('Revoking invitation', { invitationId, workspaceId })

  const { error } = await supabase
    .from('workspace_invitations')
    .delete()
    .eq('id', invitationId)
    .eq('workspace_id', workspaceId)

  if (error) {
    logger.error('Failed to revoke invitation', { error: error.message })
    throw new Error(`Failed to revoke invitation: ${error.message}`)
  }

  logger.info('Invitation revoked successfully', { invitationId })
}

/**
 * Check if an invitation is valid (not expired, status is PENDING)
 * This will automatically mark expired invitations as EXPIRED
 */
export async function isInvitationValid(token: string): Promise<boolean> {
  const supabase = createSupabaseAdminClient()

  // First, mark any expired invitations with this token
  const { error: updateError } = await supabase
    .from('workspace_invitations')
    .update({ status: InvitationStatus.EXPIRED, updated_at: new Date().toISOString() })
    .eq('token', token)
    .eq('status', InvitationStatus.PENDING)
    .lt('expires_at', new Date().toISOString())

  if (updateError) {
    logger.warn('Failed to mark invitation as expired', { error: updateError.message })
  }

  // Now fetch the invitation
  const invitation = await findInvitationByToken(token)

  if (!invitation) {
    return false
  }

  if (invitation.status !== InvitationStatus.PENDING) {
    return false
  }

  // Double-check expiry (should already be marked as expired if past date)
  if (new Date(invitation.expires_at) < new Date()) {
    return false
  }

  return true
}

/**
 * Mark expired invitations as EXPIRED (cleanup job)
 */
export async function markExpiredInvitations(): Promise<number> {
  const supabase = createSupabaseAdminClient()

  logger.debug('Marking expired invitations')

  const { data, error } = await supabase
    .from('workspace_invitations')
    .update({ status: InvitationStatus.EXPIRED })
    .eq('status', InvitationStatus.PENDING)
    .lt('expires_at', new Date().toISOString())
    .select()

  if (error) {
    throw new Error(`Failed to mark expired invitations: ${error.message}`)
  }

  return data.length
}

/**
 * Generate a secure invitation token
 */
function generateInvitationToken(): string {
  // Use Node.js crypto module
  const crypto = require('crypto')
  return crypto.randomBytes(32).toString('hex')
}
