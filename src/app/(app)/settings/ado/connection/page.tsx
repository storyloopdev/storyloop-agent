import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { setupService } from '@shared/services/setup.service'
import { PageHeader } from '@/components/page-header'
import { Stack } from '@/components/layout'
import { ConnectionSettings } from './_components/connection-settings'

export const dynamic = 'force-dynamic'

export default async function ConnectionPage() {
  const session = await requireWorkspaceAdmin()
  const config = await setupService.getConfiguration(session.workspaceId)

  return (
    <Stack gap={6} maxWidth="narrow">
      <PageHeader
        title="Connection"
        description="Configure your Azure DevOps organization, project, and authentication."
      />
      <ConnectionSettings config={config} />
    </Stack>
  )
}
