import { setupService } from '@shared/services/setup.service'
import { syncService } from '@shared/services/sync.service'
import SyncTab from '../tabs/SyncTab'

export default async function SyncSettingsPage() {
  const [syncInfo, isConfigured, runs] = await Promise.all([
    syncService.getLastSyncInfo(),
    setupService.isADOConfigured(),
    syncService.getRecentRuns(6),
  ])

  return (
    <section className="bg-neutral-50">
      <div className="mx-auto max-w-2xl space-y-8 px-6 py-8">
        <header className="space-y-1">
          <h1 className="text-xl font-semibold text-neutral-900">Sync</h1>
          <p className="text-sm text-neutral-500">Review the latest sync status and manage manual imports from Azure DevOps.</p>
        </header>

        <SyncTab
          lastSyncAt={syncInfo?.lastSyncAt ? syncInfo.lastSyncAt.toISOString() : null}
          lastSyncItemCount={syncInfo?.lastSyncItemCount ?? 0}
          lastStatus={syncInfo?.status ?? null}
          scope={syncInfo?.scope ?? 'User Story · states ≠ New/Closed/Removed'}
          runs={runs}
          isConfigured={isConfigured}
        />
      </div>
    </section>
  )
}
