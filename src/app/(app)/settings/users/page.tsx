import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { UsersClient } from './users-client'
import { listMembers } from '@/app/(app)/workspaces/actions'
import type { WorkspaceRole } from '@/lib/permissions'

export const dynamic = 'force-dynamic'

export default async function UsersPage() {
  const session = await requireWorkspaceAdmin()

  // Fetch current members
  const membersResult = await listMembers()
  const members = (membersResult?.data?.members || []).map(m => ({
    ...m,
    role: m.role as WorkspaceRole,
  }))

  return (
    <div className="w-full">
      <UsersClient 
        initialMembers={members}
        currentUserId={session.userId}
        currentUserRole={session.workspaceRole!}
      />
    </div>
  )
}

