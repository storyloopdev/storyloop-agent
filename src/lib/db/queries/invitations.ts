// @ts-nocheck - Database types need regeneration for organization_invitations table
import { createSupabaseAdminClient } from '../supabase'
import type { Database } from '../database.types'

type Invitation = Database['public']['Tables']['organization_invitations']['Row']
type InvitationInsert = Omit<Database['public']['Tables']['organization_invitations']['Insert'], 'id' | 'created_at'>

export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'EXPIRED'

/**
 * Create a new organization invitation
 */
export async function createInvitation(
  data: {
    organizationId: string
    email: string
    role: 'MEMBER' | 'ADMIN' | 'OWNER'
    invitedBy: string
  }
): Promise<Invitation> {
  const supabase = createSupabaseAdminClient()

  const { data: invitation, error } = await supabase
    .from('organization_invitations')
    .insert({
      organization_id: data.organizationId,
      email: data.email,
      role: data.role,
      invited_by: data.invitedBy,
      status: 'PENDING',
      token: generateInvitationToken(),
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create invitation: ${error.message}`)
  }

  return invitation
}

/**
 * Find invitation by token
 */
export async function findInvitationByToken(token: string): Promise<Invitation | null> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('organization_invitations')
    .select('*')
    .eq('token', token)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to find invitation: ${error.message}`)
  }

  return data
}

/**
 * Find pending invitations by email
 */
export async function findPendingInvitationsByEmail(email: string): Promise<Invitation[]> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('organization_invitations')
    .select('*')
    .eq('email', email.toLowerCase())
    .eq('status', 'PENDING')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to find invitations: ${error.message}`)
  }

  return data
}

/**
 * List invitations for an organization
 */
export async function listInvitationsByOrganization(
  organizationId: string,
  options: {
    status?: InvitationStatus
    limit?: number
  } = {}
): Promise<Invitation[]> {
  const supabase = createSupabaseAdminClient()

  let query = supabase
    .from('organization_invitations')
    .select('*')
    .eq('organization_id', organizationId)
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

  return data
}

/**
 * Accept an invitation
 */
export async function acceptInvitation(token: string, userId: string): Promise<Invitation> {
  const supabase = createSupabaseAdminClient()

  const { data: invitation, error } = await supabase
    .from('organization_invitations')
    .update({
      status: 'ACCEPTED',
      accepted_at: new Date().toISOString(),
      accepted_by: userId,
    })
    .eq('token', token)
    .eq('status', 'PENDING')
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to accept invitation: ${error.message}`)
  }

  return invitation
}

/**
 * Revoke/delete an invitation
 */
export async function revokeInvitation(invitationId: string, organizationId: string): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('organization_invitations')
    .delete()
    .eq('id', invitationId)
    .eq('organization_id', organizationId)

  if (error) {
    throw new Error(`Failed to revoke invitation: ${error.message}`)
  }
}

/**
 * Check if an invitation is valid (not expired, status is PENDING)
 */
export async function isInvitationValid(token: string): Promise<boolean> {
  const invitation = await findInvitationByToken(token)

  if (!invitation) {
    return false
  }

  if (invitation.status !== 'PENDING') {
    return false
  }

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

  const { data, error } = await supabase
    .from('organization_invitations')
    .update({ status: 'EXPIRED' })
    .eq('status', 'PENDING')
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
  const crypto = require('crypto')
  return crypto.randomBytes(32).toString('hex')
}
