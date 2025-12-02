import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { getAgentKeys } from '@/lib/db/queries/agent-keys'
import { ApiKeysTable } from './api-keys-table'

export const dynamic = 'force-dynamic'

export default async function ApiKeysPage() {
  await requireWorkspaceAdmin()
  const workspaceId = await getCurrentWorkspaceId()

  if (!workspaceId) {
    throw new Error('No workspace selected')
  }

  // Fetch all API keys for this workspace
  const keys = await getAgentKeys(workspaceId)

  return (
    <div className="max-w-5xl mx-auto">
      <ApiKeysTable initialKeys={keys} workspaceId={workspaceId} />
    </div>
  )
}
