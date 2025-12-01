import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { agentManagementService } from '@/lib/services/agent-management.service'
import { getReviewFieldsConfig } from '@/lib/db/queries/settings'
import AgentDashboard from './agent-dashboard'

export const dynamic = 'force-dynamic'

export default async function AgentsPage() {
  await requireWorkspaceAdmin()
  const workspaceId = await getCurrentWorkspaceId()

  if (!workspaceId) {
    throw new Error('No workspace selected')
  }

  // Get agent dashboard data and review fields in parallel
  const [dashboard, reviewFields] = await Promise.all([
    agentManagementService.getAgentDashboard(workspaceId),
    getReviewFieldsConfig(workspaceId),
  ])

  return (
    <div className="w-full">
      <AgentDashboard
        initialData={{ ...dashboard, reviewFields }}
        workspaceId={workspaceId}
      />
    </div>
  )
}
