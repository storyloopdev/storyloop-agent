import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { agentManagementService } from '@shared/services/agent-management.service'

import AgentsTab from './agents-tab'

export const dynamic = 'force-dynamic'

export default async function AgentsSettingsPage() {
  await requireWorkspaceAdmin()

  const stats = await agentManagementService.getDashboardStats()

  return (
    <section>
      <div className="w-full space-y-8">
        <header className="space-y-1">
          <h1 className="text-xl font-semibold text-neutral-900">Agents</h1>
          <p className="text-sm text-neutral-500">
            Monitor and control background worker agents that process queued jobs.
          </p>
        </header>

        <AgentsTab stats={stats} />
      </div>
    </section>
  )
}
