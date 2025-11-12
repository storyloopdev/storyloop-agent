import { requireAdmin } from '@/lib/auth/guards'
import { OrganizationSettingsClient } from './organization-settings-client'
import { listMembers } from '@/app/(app)/organizations/actions'
import { listInvitations } from '@/app/(app)/settings/invitations/actions'

export default async function OrganizationSettingsPage() {
  await requireAdmin()

  // Fetch current members and pending invitations
  const [membersResult, invitationsResult] = await Promise.all([
    listMembers(),
    listInvitations({ status: 'PENDING' }),
  ])

  const members = membersResult?.data?.members || []
  const invitations = invitationsResult?.data?.invitations || []

  return (
    <div className="container max-w-4xl mx-auto py-8">
      <OrganizationSettingsClient
        initialMembers={members}
        initialInvitations={invitations}
      />
    </div>
  )
}
