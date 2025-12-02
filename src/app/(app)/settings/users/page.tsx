import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { UsersTable } from './users-table'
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

  // workspaceRole is guaranteed by requireWorkspaceAdmin, default to ADMIN for type safety
  const currentUserRole = session.workspaceRole ?? 'ADMIN'

  return (
    <div className="max-w-5xl mx-auto">
      <UsersTable
        initialMembers={members}
        currentUserId={session.userId}
        currentUserRole={currentUserRole}
      />
    </div>
  )
}

