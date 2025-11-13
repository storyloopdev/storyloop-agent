import { requireOrgAdmin } from '@/lib/auth/guards'
import { OrganizationSettingsClient } from './organization-settings-client'
import { listMembers } from '@/app/(app)/organizations/actions'
import { listInvitations } from '@/app/(app)/settings/invitations/actions'
import type { OrganizationRole } from '@/lib/permissions'

export const dynamic = 'force-dynamic'

export default async function OrganizationSettingsPage() {
  await requireOrgAdmin()

  // Fetch current members and pending invitations
  const [membersResult, invitationsResult] = await Promise.all([
    listMembers(),
    listInvitations({ status: 'PENDING' }),
  ])

  const members = (membersResult?.data?.members || []).map(m => ({
    ...m,
    role: m.role as OrganizationRole,
  }))
  const invitations = invitationsResult?.data?.invitations || []

  return (
    <div className="w-full">
      <OrganizationSettingsClient
        initialMembers={members}
        initialInvitations={invitations}
      />
    </div>
  )
}
