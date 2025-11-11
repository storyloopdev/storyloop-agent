import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActivityIcon, AlertTriangleIcon, ArrowLeftIcon, RefreshCwIcon } from 'lucide-react'
import type { AgentType, BackgroundJob } from '@prisma/client'

import { requireAdmin } from '@/lib/auth/guards'
import { Badge } from '@/components/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/card'
import { Button } from '@/components/button'
import { agentManagementService } from '@shared/services/agent-management.service'

export const dynamic = 'force-dynamic'

const VALID_AGENT_TYPES: AgentType[] = ['CLARITY_SUGGESTION', 'ADO_SYNC', 'CONSENSUS_EVALUATION']

const formatAgentType = (type: AgentType): string => {
  switch (type) {
    case 'CLARITY_SUGGESTION':
      return 'AI Writing Assistant'
    case 'ADO_SYNC':
      return 'Work Item Importer'
    case 'CONSENSUS_EVALUATION':
      return 'Approval Tracker'
    default:
      return type
  }
}

const getAgentDescription = (type: AgentType): string => {
  switch (type) {
    case 'CLARITY_SUGGESTION':
      return 'Analyzes work items with low clarity scores and generates AI-powered improvements for titles, descriptions, and acceptance criteria.'
    case 'ADO_SYNC':
      return 'Synchronizes work items from your Azure DevOps project to the local database, keeping your review queue up-to-date.'
    case 'CONSENSUS_EVALUATION':
      return 'Monitors voting activity on AI suggestions, tracks consensus thresholds, and awards points to reviewers for approved suggestions.'
    default:
      return 'No description available'
  }
}

const formatDateTime = (date: Date | null): string => {
  if (!date) return 'Never'

  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date))
}

const formatDuration = (ms: number | null): string => {
  if (ms === null || Number.isNaN(ms)) return '—'
  if (ms < 1000) return `${Math.round(ms)}ms`

  const seconds = Math.round(ms / 1000)
  if (seconds < 60) return `${seconds}s`

  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60

  return `${minutes}m ${remainingSeconds}s`
}

const formatJobStatus = (job: BackgroundJob) => {
  switch (job.status) {
    case 'PENDING':
      return {
        label: 'Pending',
        variant: 'secondary' as const,
        className: 'text-blue-700 bg-blue-50',
      }
    case 'RUNNING':
      return {
        label: 'Running',
        variant: 'default' as const,
        className: 'bg-amber-500 text-white',
      }
    case 'COMPLETED':
      return {
        label: 'Completed',
        variant: 'outline' as const,
        className: 'border-green-200 text-green-700',
      }
    case 'FAILED':
      return {
        label: 'Failed',
        variant: 'outline' as const,
        className: 'border-red-200 text-red-700',
      }
    default:
      return {
        label: job.status,
        variant: 'secondary' as const,
        className: 'text-neutral-700',
      }
  }
}

const isValidAgentType = (value: string): value is AgentType => {
  return VALID_AGENT_TYPES.includes(value as AgentType)
}

interface AgentDetailsPageProps {
  params: Promise<{
    type: string
  }>
}

export default async function AgentDetailsPage({ params }: AgentDetailsPageProps) {
  await requireAdmin()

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
  const totalJobsProcessed = agents.reduce((sum, agent) => sum + agent.jobsProcessed, 0)
  const totalJobsSucceeded = agents.reduce((sum, agent) => sum + agent.jobsSucceeded, 0)
  const totalJobsFailed = agents.reduce((sum, agent) => sum + agent.jobsFailed, 0)
  const totalProcessingTime = agents.reduce((sum, agent) => {
    if (!agent.avgProcessingMs) return sum
    return sum + agent.avgProcessingMs * agent.jobsProcessed
  }, 0)
  const averageProcessingMs =
    totalJobsProcessed > 0 ? totalProcessingTime / totalJobsProcessed : null
  const lastHeartbeat = agents.reduce<Date | null>((latest, agent) => {
    if (!agent.lastHeartbeatAt) return latest
    if (!latest || agent.lastHeartbeatAt > latest) {
      return agent.lastHeartbeatAt
    }
    return latest
  }, null)

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-neutral-200 pb-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <ActivityIcon className="h-5 w-5 text-neutral-500" />
            <h1 className="text-xl font-semibold text-neutral-900">
              {formatAgentType(type)}
            </h1>
            <Badge variant="secondary">{type}</Badge>
          </div>
          <p className="text-sm text-neutral-600">
            {getAgentDescription(type)}
          </p>
          <p className="text-xs text-neutral-500">
            Monitor worker health, queue metrics, and recent job activity for this agent type.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/settings/agents" className="gap-2">
              <ArrowLeftIcon className="h-4 w-4" />
              Back to Agents
            </Link>
          </Button>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Workers</CardTitle>
            <CardDescription>Current worker fleet status</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-3xl font-semibold text-neutral-900">
              {activeAgents.length} <span className="text-sm text-neutral-500">active</span>
            </p>
            <p className="text-sm text-neutral-600">
              {processingAgents.length} processing | {offlineAgents.length} offline | {totalAgents}{' '}
              total
            </p>
            <p className="text-xs text-neutral-500">
              Last heartbeat: {formatDateTime(lastHeartbeat)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Queue</CardTitle>
            <CardDescription>Job volume by status</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="font-medium text-blue-600">{queue.PENDING}</p>
                <p className="text-xs text-neutral-500">Pending</p>
              </div>
              <div>
                <p className="font-medium text-yellow-600">{queue.RUNNING}</p>
                <p className="text-xs text-neutral-500">Running</p>
              </div>
              <div>
                <p className="font-medium text-green-600">{queue.COMPLETED}</p>
                <p className="text-xs text-neutral-500">Completed</p>
              </div>
              <div>
                <p className="font-medium text-red-600">{queue.FAILED}</p>
                <p className="text-xs text-neutral-500">Failed</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Performance</CardTitle>
            <CardDescription>Recent processing statistics</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-3xl font-semibold text-neutral-900">
              {formatDuration(averageProcessingMs)}
            </p>
            <p className="text-sm text-neutral-600">
              {totalJobsSucceeded.toLocaleString()} succeeded | {totalJobsFailed.toLocaleString()} failed
            </p>
            <p className="text-xs text-neutral-500">
              {totalJobsProcessed.toLocaleString()} jobs processed overall
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Active Workers</CardTitle>
          <CardDescription>Real-time view of registered workers for this agent type</CardDescription>
        </CardHeader>
        <CardContent>
          {agents.length === 0 ? (
            <div className="flex items-center gap-3 rounded-md border border-dashed border-neutral-300 bg-neutral-50 p-4 text-sm text-neutral-500">
              <AlertTriangleIcon className="h-4 w-4" />
              No workers have registered for this agent type yet.
            </div>
          ) : (
            <div className="overflow-hidden rounded-md border border-neutral-200">
              <table className="min-w-full divide-y divide-neutral-200 text-sm">
                <thead className="bg-neutral-50 text-left text-xs font-semibold uppercase text-neutral-500">
                  <tr>
                    <th className="px-4 py-2">Worker ID</th>
                    <th className="px-4 py-2">Status</th>
                    <th className="px-4 py-2">Jobs Processed</th>
                    <th className="px-4 py-2">Avg Duration</th>
                    <th className="px-4 py-2">Last Heartbeat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 bg-white">
                  {agents.map((agent) => (
                    <tr key={agent.workerId} className="text-neutral-700">
                      <td className="px-4 py-3 font-mono text-xs">{agent.workerId}</td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            agent.status === 'PROCESSING'
                              ? 'default'
                              : agent.status === 'IDLE'
                                ? 'secondary'
                                : 'outline'
                          }
                        >
                          {agent.status.toLowerCase()}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-neutral-900">
                          {agent.jobsSucceeded}
                        </span>{' '}
                        <span className="text-xs text-neutral-500">
                          / {agent.jobsProcessed} total
                        </span>
                      </td>
                      <td className="px-4 py-3">{formatDuration(agent.avgProcessingMs)}</td>
                      <td className="px-4 py-3 text-xs text-neutral-500">
                        {formatDateTime(agent.lastHeartbeatAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Jobs</CardTitle>
            <CardDescription>Latest activity across this agent&apos;s queue</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentJobs.length === 0 ? (
              <p className="rounded-md border border-dashed border-neutral-300 bg-neutral-50 p-4 text-sm text-neutral-500">
                No recent jobs found for this agent type.
              </p>
            ) : (
              recentJobs.map((job) => {
                const status = formatJobStatus(job)
                return (
                  <div
                    key={job.id}
                    className="rounded-md border border-neutral-200 p-3 text-sm text-neutral-700"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-neutral-500">{job.id}</span>
                      <Badge variant={status.variant} className={status.className}>
                        {status.label}
                      </Badge>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-neutral-500">
                      <span>Run at {formatDateTime(job.runAt)}</span>
                      {job.processedAt && <span>Processed {formatDateTime(job.processedAt)}</span>}
                      <span>Attempts: {job.attempts}</span>
                      {job.lastError && job.status === 'FAILED' && (
                        <span className="text-red-600">Error: {job.lastError}</span>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Failed Jobs</CardTitle>
            <CardDescription>Investigate issues blocking successful completion</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {failedJobs.length === 0 ? (
              <p className="rounded-md border border-dashed border-neutral-300 bg-neutral-50 p-4 text-sm text-neutral-500">
                No failed jobs detected for this agent type.
              </p>
            ) : (
              failedJobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs">{job.id}</span>
                    <Badge variant="outline" className="border-red-200 text-red-700">
                      Failed
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs">
                    Last error:{' '}
                    <span className="font-medium">{job.lastError ?? 'Unknown error'}</span>
                  </p>
                  <p className="mt-1 text-xs text-red-600">
                    Last updated {formatDateTime(job.updatedAt)}
                  </p>
                  <div className="mt-2 flex items-center gap-2 text-xs text-red-600">
                    <RefreshCwIcon className="h-3 w-3" />
                    Retry status will move the job back to pending.
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  )
}

