import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { setupService } from '@shared/services/setup.service'
import ADOConfigTab from '../tabs/ado-config-tab'
import { DEFAULT_SUGGESTION_RULES } from '@shared/suggestion/rules'

export const dynamic = 'force-dynamic'

export default async function ADOSettingsPage() {
  const session = await requireWorkspaceAdmin()

  const config = await setupService.getConfiguration(session.workspaceId)
  const isConfigured = await setupService.isADOConfigured(session.workspaceId)

  return (
    <section>
      <div className="w-full space-y-8">
        <header className="space-y-1">
          <h1 className="text-xl font-semibold text-neutral-900">Azure DevOps</h1>
          <p className="text-sm text-neutral-500">
            Connect your Azure DevOps project and choose the metadata reviewers see during reviews.
          </p>
        </header>

        {!isConfigured && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
            Enter your Azure DevOps organization, project, and personal access token to start syncing work items.
          </div>
        )}

        <ADOConfigTab config={config} suggestionRules={DEFAULT_SUGGESTION_RULES} />
      </div>
    </section>
  )
}
