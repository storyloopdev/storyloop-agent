import { requireOrgAdmin } from '@/lib/auth/guards'
import { InvitationsClient } from './invitations-client'
import { listInvitations } from '@/app/(app)/organizations/actions'

export const dynamic = 'force-dynamic'

export default async function InvitationsPage() {
  await requireOrgAdmin()

  // Fetch pending invitations
  const invitationsResult = await listInvitations({ status: 'PENDING' })
  const invitations = invitationsResult?.data?.invitations || []

  return (
    <div className="w-full">
      <InvitationsClient initialInvitations={invitations} />
    </div>
  )
}

