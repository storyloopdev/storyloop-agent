import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { findWorkspaceById } from '@/lib/db/queries/workspaces'
import { PageHeader } from '@/components/page-header'
import { Stack } from '@/components/layout'
import { Text } from '@/components/typography'
import { WorkspaceSettings } from './_components/workspace-settings'

export const dynamic = 'force-dynamic'

export default async function WorkspaceGeneralPage() {
  await requireWorkspaceAdmin()

  const currentWorkspaceId = await getCurrentWorkspaceId()
  const workspace = currentWorkspaceId ? await findWorkspaceById(currentWorkspaceId) : null

  if (!workspace) {
    return (
      <Stack gap={8} align="center">
        <Text variant="muted">Workspace not found</Text>
      </Stack>
    )
  }

  return (
    <Stack gap={6} maxWidth="narrow">
      <PageHeader
        title="General"
        description="Manage your workspace details."
      />
      <WorkspaceSettings initialName={workspace.name} />
    </Stack>
  )
}
