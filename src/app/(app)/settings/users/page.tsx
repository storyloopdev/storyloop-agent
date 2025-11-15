import { requireOrgAdmin } from '@/lib/auth/guards'
import { UsersClient } from './users-client'
import { listMembers } from '@/app/(app)/organizations/actions'
import type { OrganizationRole } from '@/lib/permissions'

export const dynamic = 'force-dynamic'

export default async function UsersPage() {
  const session = await requireOrgAdmin()

  // Fetch current members
  const membersResult = await listMembers()
  const members = (membersResult?.data?.members || []).map(m => ({
    ...m,
    role: m.role as OrganizationRole,
  }))

  return (
    <div className="w-full">
      <UsersClient 
        initialMembers={members}
        currentUserId={session.userId}
        currentUserRole={session.organizationRole!}
      />
    </div>
  )
}

