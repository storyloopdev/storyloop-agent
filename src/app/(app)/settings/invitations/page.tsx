/**
 * InvitationsPage - Server Component
 *
 * Manages workspace invitations with server-first architecture.
 * Data fetched on server, client islands for form and actions only.
 */

import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { Stack } from '@/components/layout'
import { PageHeader } from '@/components/page-header'
import { listInvitations } from '@/app/(app)/workspaces/actions'
import { InviteForm } from './_components/invite-form'
import { InvitationsList } from './_components/invitations-list'

export const dynamic = 'force-dynamic'

export default async function InvitationsPage() {
  await requireWorkspaceAdmin()

  // Fetch pending invitations on the server
  const invitationsResult = await listInvitations({ status: 'PENDING' })
  const invitations = invitationsResult?.data?.invitations || []

  return (
    <Stack gap={6} maxWidth="narrow">
      <PageHeader
        title="Invitations"
        description="Invite team members to join this workspace."
      />
      <InviteForm />
      <InvitationsList invitations={invitations} />
    </Stack>
  )
}

