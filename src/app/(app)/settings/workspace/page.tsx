import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { WorkspaceSettingsClient } from './workspace-settings-client'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { findWorkspaceById } from '@/lib/db/queries/workspaces'

export const dynamic = 'force-dynamic'

export default async function WorkspaceSettingsPage() {
  await requireWorkspaceAdmin()

  // Fetch current workspace details
  const currentWorkspaceId = await getCurrentWorkspaceId()
  const workspace = currentWorkspaceId ? await findWorkspaceById(currentWorkspaceId) : null

  if (!workspace) {
    return (
      <div className="w-full">
        <div className="text-center py-8">
          <p className="text-muted-foreground">Workspace not found</p>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full">
      <WorkspaceSettingsClient
        initialName={workspace.name}
      />
    </div>
  )
}
