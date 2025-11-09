import { agentManagementService } from '@shared/services/agent-management.service'
import { syncService } from '@shared/services/sync.service'
import { setupService } from '@shared/services/setup.service'

import EnhancedJobsTab from './EnhancedJobsTab'

export default async function JobsSettingsPage() {
  const [stats, syncInfo, isConfigured, recentRuns] = await Promise.all([
    agentManagementService.getDashboardStats(),
    syncService.getLastSyncInfo(),
    setupService.isADOConfigured(),
    syncService.getRecentRuns(10),
  ])

  return (
    <section className="bg-neutral-50">
      <div className="mx-auto max-w-5xl space-y-8 px-6 py-8">
        <header className="space-y-1">
          <h1 className="text-xl font-semibold text-neutral-900">Background Jobs Dashboard</h1>
          <p className="text-sm text-neutral-500">
            Monitor background workers and automated task processing in real-time.
          </p>
        </header>

        <EnhancedJobsTab
          stats={stats}
          syncInfo={syncInfo}
          isConfigured={isConfigured}
          recentRuns={recentRuns}
        />
      </div>
    </section>
  )
}
