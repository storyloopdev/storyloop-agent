import { requireAdmin } from '@/lib/auth/guards'
import { agentManagementService } from '@shared/services/agent-management.service'

import AgentsTab from './agents-tab'

export const dynamic = 'force-dynamic'

export default async function AgentsSettingsPage() {
  await requireAdmin()

  const stats = await agentManagementService.getDashboardStats()

  return (
    <section className="bg-neutral-50">
      <div className="mx-auto max-w-4xl space-y-8 px-6 py-8">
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
