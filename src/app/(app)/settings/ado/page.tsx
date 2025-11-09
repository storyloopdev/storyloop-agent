import { auth } from '@/lib/auth/config'
import { redirect } from 'next/navigation'
import { setupService } from '@shared/services/setup.service'
import ADOConfigTab from '../tabs/ado-config-tab'
import { DEFAULT_CLARITY_RULES } from '@shared/clarity/rules'

export const dynamic = 'force-dynamic'

export default async function ADOSettingsPage() {
  const session = await auth()
  const isAdmin = session?.user?.role === 'ADMIN'

  if (!isAdmin) {
    redirect('/settings/sync')
  }

  const config = await setupService.getConfiguration()
  const isConfigured = await setupService.isADOConfigured()

  return (
    <section className="bg-neutral-50">
      <div className="mx-auto max-w-2xl space-y-8 px-6 py-8">
        <header className="space-y-1">
          <h1 className="text-xl font-semibold text-neutral-900">Azure DevOps</h1>
          <p className="text-sm text-neutral-500">
            Connect your Azure DevOps workspace and choose the metadata reviewers see during clarity checks.
          </p>
        </header>

        {!isConfigured && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
            Enter your organization, project, and personal access token to start syncing work items.
          </div>
        )}

        <ADOConfigTab config={config} clarityRules={DEFAULT_CLARITY_RULES} />
      </div>
    </section>
  )
}
