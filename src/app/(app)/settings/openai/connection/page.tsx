import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { setupService } from '@shared/services/setup.service'
import { PageHeader } from '@/components/page-header'
import { Stack } from '@/components/layout'
import { OpenAISettings } from './_components/openai-settings'

export const dynamic = 'force-dynamic'

export default async function OpenAIConnectionPage() {
  const session = await requireWorkspaceAdmin()

  const config = await setupService.getConfiguration(session.workspaceId)

  return (
    <Stack gap={6} maxWidth="narrow">
      <PageHeader
        title="Connection"
        description="Configure your Azure OpenAI service connection."
      />
      <OpenAISettings config={config} />
    </Stack>
  )
}
