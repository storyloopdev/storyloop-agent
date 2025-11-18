import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { InvitationsClient } from './invitations-client'
import { listInvitations } from '@/app/(app)/workspaces/actions'

export const dynamic = 'force-dynamic'

export default async function InvitationsPage() {
  await requireWorkspaceAdmin()

  // Fetch pending invitations
  const invitationsResult = await listInvitations({ status: 'PENDING' })
  const invitations = invitationsResult?.data?.invitations || []

  return <InvitationsClient initialInvitations={invitations} />
}

