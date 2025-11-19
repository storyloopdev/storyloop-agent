import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { agentManagementService } from '@/lib/services/agent-management.service'
import AgentDashboard from './AgentDashboard'

export const dynamic = 'force-dynamic'

export default async function AgentsPage() {
  await requireWorkspaceAdmin()
  const workspaceId = await getCurrentWorkspaceId()

  if (!workspaceId) {
    throw new Error('No workspace selected')
  }

  const dashboard = await agentManagementService.getAgentDashboard(workspaceId)

  return (
    <section>
      <div className="w-full space-y-8">
        <header className="space-y-1">
          <h1 className="text-xl font-semibold text-neutral-900">Workspace Agent</h1>
          <p className="text-sm text-neutral-500">
            Manage your workspace&apos;s background agent for Azure DevOps synchronization and AI-powered suggestions.
          </p>
        </header>

        <AgentDashboard initialData={dashboard} />
      </div>
    </section>
  )
}
