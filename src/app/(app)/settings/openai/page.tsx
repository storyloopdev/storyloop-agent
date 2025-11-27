import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { setupService } from '@shared/services/setup.service'
import OpenAIConfigTab from '../tabs/openai-config-tab'

export const dynamic = 'force-dynamic'

export default async function OpenAISettingsPage() {
  const session = await requireWorkspaceAdmin()

  const config = await setupService.getConfiguration(session.workspaceId)
  const isConfigured = await setupService.hasSuggestionConfiguration(session.workspaceId)

  return (
    <section>
      <div className="w-full space-y-8">
        <header className="space-y-1">
          <h1 className="text-xl font-semibold text-neutral-900">Azure OpenAI</h1>
          <p className="text-sm text-neutral-500">
            Configure your Azure OpenAI credentials for AI-powered suggestions.
          </p>
        </header>

        {!isConfigured && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
            Enter your Azure OpenAI endpoint, deployment name, and API key to enable AI suggestions.
          </div>
        )}

        <OpenAIConfigTab config={config} />
      </div>
    </section>
  )
}
