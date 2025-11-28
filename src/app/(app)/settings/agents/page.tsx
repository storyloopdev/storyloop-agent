import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { agentManagementService } from '@/lib/services/agent-management.service'
import AgentDashboard from './agent-dashboard'

export const dynamic = 'force-dynamic'

export default async function AgentsPage() {
  await requireWorkspaceAdmin()
  const workspaceId = await getCurrentWorkspaceId()

  if (!workspaceId) {
    throw new Error('No workspace selected')
  }

  // Get agent dashboard data
  const dashboard = await agentManagementService.getAgentDashboard(workspaceId)

  return (
    <div className="w-full">
      <AgentDashboard initialData={dashboard} workspaceId={workspaceId} />
    </div>
  )
}
