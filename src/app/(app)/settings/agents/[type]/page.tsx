import { notFound } from 'next/navigation'
import type { Database } from '@/lib/db/database.types'
import { Stack } from '@/components/layout'
import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { agentManagementService } from '@shared/services/agent-management.service'

import { AgentDetailHeader } from './_components/agent-detail-header'
import { AgentStatsGrid } from './_components/agent-stats-grid'
import { AgentWorkersTable } from './_components/agent-workers-table'
import { AgentJobsCards } from './_components/agent-jobs-cards'

export const dynamic = 'force-dynamic'

type AgentType = Database['public']['Enums']['agent_type']

const VALID_AGENT_TYPES: AgentType[] = ['SUGGESTION', 'FETCHER', 'APPLY']

const isValidAgentType = (value: string): value is AgentType => {
  return VALID_AGENT_TYPES.includes(value as AgentType)
}

interface AgentDetailsPageProps {
  params: Promise<{
    type: string
  }>
}

export default async function AgentDetailsPage({ params }: AgentDetailsPageProps) {
  await requireWorkspaceAdmin()

  const { type: rawTypeParam } = await params
  const rawType = rawTypeParam?.toUpperCase()

  if (!rawType || !isValidAgentType(rawType)) {
    notFound()
  }

  const type = rawType as AgentType

  const details = await agentManagementService.getAgentTypeDetails(type)

  if (!details) {
    notFound()
  }

  const { agents, queue, recentJobs, failedJobs } = details
  const totalAgents = agents.length
  const activeAgents = agents.filter((agent) => agent.status !== 'OFFLINE')
  const processingAgents = agents.filter((agent) => agent.status === 'PROCESSING')
  const offlineAgents = agents.filter((agent) => agent.status === 'OFFLINE')

  const totalJobsProcessed = queue.COMPLETED + queue.FAILED
  const totalJobsSucceeded = queue.COMPLETED
  const totalJobsFailed = queue.FAILED
  const averageProcessingMs = null

  const lastHeartbeat = agents.reduce<Date | null>((latest, agent) => {
    if (!agent.last_heartbeat_at) return latest
    const agentDate = new Date(agent.last_heartbeat_at)
    if (!latest || agentDate > latest) {
      return agentDate
    }
    return latest
  }, null)

  return (
    <Stack gap={6} asChild>
      <section>
        <AgentDetailHeader type={type} />

        <AgentStatsGrid
          activeAgentsCount={activeAgents.length}
          processingCount={processingAgents.length}
          offlineCount={offlineAgents.length}
          totalAgents={totalAgents}
          lastHeartbeat={lastHeartbeat}
          queue={queue}
          totalJobsProcessed={totalJobsProcessed}
          totalJobsSucceeded={totalJobsSucceeded}
          totalJobsFailed={totalJobsFailed}
          averageProcessingMs={averageProcessingMs}
        />

        <AgentWorkersTable agents={agents} />

        <AgentJobsCards recentJobs={recentJobs} failedJobs={failedJobs} />
      </section>
    </Stack>
  )
}
