import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { setupService } from '@shared/services/setup.service'
import { PageHeader } from '@/components/page-header'
import { InfoBox } from '@/components/info-box'
import { Stack } from '@/components/layout'
import OpenAIConfigTab from '../tabs/openai-config-tab'

export const dynamic = 'force-dynamic'

export default async function OpenAISettingsPage() {
  const session = await requireWorkspaceAdmin()

  const config = await setupService.getConfiguration(session.workspaceId)
  const isConfigured = await setupService.hasSuggestionConfiguration(session.workspaceId)

  return (
    <Stack gap={8}>
      <PageHeader
        title="Azure OpenAI"
        description="Configure your Azure OpenAI credentials for AI-powered suggestions."
      />

      {!isConfigured && (
        <InfoBox variant="info">
          Enter your Azure OpenAI endpoint, deployment name, and API key to enable AI suggestions.
        </InfoBox>
      )}

      <OpenAIConfigTab config={config} />
    </Stack>
  )
}
