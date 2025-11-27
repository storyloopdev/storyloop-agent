import { ActivityIcon, RefreshCwIcon, CheckCircleIcon } from 'lucide-react'
import type { Database } from '@/lib/db/database.types'
import { Grid, Stack, Inline } from '@/components/layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/card'
import { Badge } from '@/components/badge'
import { EmptyState } from '@/components/empty-state'
import { Text } from '@/components/typography/text'

type BackgroundJob = Database['public']['Tables']['background_jobs']['Row']

interface AgentJobsCardsProps {
  recentJobs: BackgroundJob[]
  failedJobs: BackgroundJob[]
}

const formatDateTime = (date: Date | null): string => {
  if (!date) return 'Never'

  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date))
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

export function AgentJobsCards({ recentJobs, failedJobs }: AgentJobsCardsProps) {
  return (
    <Grid cols={2} gap={4}>
      <Card>
        <CardHeader>
          <CardTitle>Recent Jobs</CardTitle>
          <CardDescription>Latest activity across this agent&apos;s queue</CardDescription>
        </CardHeader>
        <CardContent>
          <Stack gap={3}>
            {recentJobs.length === 0 ? (
              <EmptyState
                icon={<ActivityIcon />}
                title="No recent jobs"
                description="No recent jobs found for this agent type."
              />
            ) : (
              recentJobs.map((job) => {
                const status = formatJobStatus(job)
                return (
                  <JobCard key={job.id} job={job} status={status} />
                )
              })
            )}
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Failed Jobs</CardTitle>
          <CardDescription>Investigate issues blocking successful completion</CardDescription>
        </CardHeader>
        <CardContent>
          <Stack gap={3}>
            {failedJobs.length === 0 ? (
              <EmptyState
                icon={<CheckCircleIcon />}
                title="No failed jobs"
                description="No failed jobs detected for this agent type."
              />
            ) : (
              failedJobs.map((job) => (
                <FailedJobCard key={job.id} job={job} />
              ))
            )}
          </Stack>
        </CardContent>
      </Card>
    </Grid>
  )
}

interface JobCardProps {
  job: BackgroundJob
  status: {
    label: string
    variant: 'default' | 'secondary' | 'outline'
    className: string
  }
}

function JobCard({ job, status }: JobCardProps) {
  return (
    <div className="rounded-md border border-neutral-200 p-3">
      <Inline justify="between" gap={2}>
        <Text variant="help" className="font-mono">{job.id}</Text>
        <Badge variant={status.variant} className={status.className}>
          {status.label}
        </Badge>
      </Inline>
      <Inline wrap gap={3} className="mt-2">
        <Text variant="help">Run at {formatDateTime(new Date(job.run_at))}</Text>
        {job.processed_at && <Text variant="help">Processed {formatDateTime(new Date(job.processed_at))}</Text>}
        <Text variant="help">Attempts: {job.attempts}</Text>
        {job.last_error && job.status === 'FAILED' && (
          <Text variant="error">Error: {job.last_error}</Text>
        )}
      </Inline>
    </div>
  )
}

function FailedJobCard({ job }: { job: BackgroundJob }) {
  return (
    <div className="rounded-md border border-red-200 bg-red-50 p-3">
      <Inline justify="between" gap={2}>
        <Text variant="help" className="font-mono">{job.id}</Text>
        <Badge variant="outline" className="border-red-200 text-red-700">
          Failed
        </Badge>
      </Inline>
      <Stack gap={1} className="mt-2">
        <Text variant="help">
          Last error: <span className="font-medium">{job.last_error ?? 'Unknown error'}</span>
        </Text>
        <Text variant="error">
          Last updated {formatDateTime(new Date(job.updated_at))}
        </Text>
        <Inline gap={2}>
          <RefreshCwIcon className="h-3 w-3 text-red-600" />
          <Text variant="error">Retry status will move the job back to pending.</Text>
        </Inline>
      </Stack>
    </div>
  )
}
