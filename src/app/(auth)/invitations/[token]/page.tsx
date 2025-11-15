import { redirect } from 'next/navigation'
import { setPendingInvitation } from '@/lib/invitation/context'
import { isInvitationValid, findInvitationByToken } from '@/lib/db/queries/invitations'
import { findOrganizationById } from '@/lib/db/queries/organizations'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { InvitationPreviewClient } from './invitation-preview-client'

interface PublicInvitationPageProps {
  params: Promise<{
    token: string
  }>
}

export default async function PublicInvitationPage(props: PublicInvitationPageProps) {
  const params = await props.params
  const { token } = params

  // Store invitation token in cookie for auth flow
  await setPendingInvitation(token)

  // Check if user is already authenticated
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    // If authenticated, redirect to authenticated invitation page
    redirect(`/invitations/${token}`)
  }

  // Validate invitation
  const isValid = await isInvitationValid(token)
  if (!isValid) {
    return (
      <div className="container max-w-2xl mx-auto py-12">
        <div className="rounded-lg border border-red-200 bg-red-50 p-6">
          <h1 className="text-2xl font-bold text-red-900 mb-2">Invalid or Expired Invitation</h1>
          <p className="text-red-700 mb-4">
            This invitation link is no longer valid. It may have expired or been revoked.
          </p>
          <p className="text-sm text-red-600">
            Please contact your organization administrator to request a new invitation.
          </p>
        </div>
      </div>
    )
  }

  // Fetch invitation details
  const invitation = await findInvitationByToken(token)
  if (!invitation) {
    redirect('/login')
  }

  const organization = await findOrganizationById(invitation.organization_id)
  if (!organization) {
    redirect('/login')
  }

  return (
    <div className="container max-w-2xl mx-auto py-12">
      <InvitationPreviewClient
        invitation={{
          email: invitation.email,
          role: invitation.role,
          expiresAt: invitation.expires_at,
        }}
        organization={{
          name: organization.name,
          slug: organization.slug,
        }}
        token={token}
      />
    </div>
  )
}
