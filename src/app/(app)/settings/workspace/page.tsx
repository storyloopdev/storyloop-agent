import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { WorkspaceSettings } from './workspace-settings'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { findWorkspaceById } from '@/lib/db/queries/workspaces'
import { Stack } from '@/components/layout'
import { Text } from '@/components/typography'

export const dynamic = 'force-dynamic'

export default async function WorkspaceSettingsPage() {
  await requireWorkspaceAdmin()

  // Fetch current workspace details
  const currentWorkspaceId = await getCurrentWorkspaceId()
  const workspace = currentWorkspaceId ? await findWorkspaceById(currentWorkspaceId) : null

  if (!workspace) {
    return (
      <Stack gap={8} align="center">
        <Text variant="muted">Workspace not found</Text>
      </Stack>
    )
  }

  return <WorkspaceSettings initialName={workspace.name} />
}
