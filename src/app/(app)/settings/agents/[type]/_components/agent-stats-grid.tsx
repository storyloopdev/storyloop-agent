import { Grid, Stack } from '@/components/layout'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/card'
import { Heading } from '@/components/typography/heading'
import { Text } from '@/components/typography/text'

interface QueueStats {
  PENDING: number
  RUNNING: number
  COMPLETED: number
  FAILED: number
}

interface AgentStatsGridProps {
  activeAgentsCount: number
  processingCount: number
  offlineCount: number
  totalAgents: number
  lastHeartbeat: Date | null
  queue: QueueStats
  totalJobsProcessed: number
  totalJobsSucceeded: number
  totalJobsFailed: number
  averageProcessingMs: number | null
}

const formatDateTime = (date: Date | null): string => {
  if (!date) return 'Never'

  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date))
}

const formatDuration = (ms: number | null): string => {
  if (ms === null || Number.isNaN(ms)) return 'N/A'
  if (ms < 1000) return `${Math.round(ms)}ms`

  const seconds = Math.round(ms / 1000)
  if (seconds < 60) return `${seconds}s`

  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60

  return `${minutes}m ${remainingSeconds}s`
}

export function AgentStatsGrid({
  activeAgentsCount,
  processingCount,
  offlineCount,
  totalAgents,
  lastHeartbeat,
  queue,
  totalJobsProcessed,
  totalJobsSucceeded,
  totalJobsFailed,
  averageProcessingMs,
}: AgentStatsGridProps) {
  return (
    <Grid cols={3} gap={4}>
      <Card>
        <CardHeader>
          <CardTitle>Workers</CardTitle>
          <CardDescription>Current worker fleet status</CardDescription>
        </CardHeader>
        <CardContent>
          <Stack gap={2}>
            <Heading level="page">
              {activeAgentsCount} <Text as="span" variant="help">active</Text>
            </Heading>
            <Text variant="secondary">
              {processingCount} processing | {offlineCount} offline | {totalAgents} total
            </Text>
            <Text variant="help">
              Last heartbeat: {formatDateTime(lastHeartbeat)}
            </Text>
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Queue</CardTitle>
          <CardDescription>Job volume by status</CardDescription>
        </CardHeader>
        <CardContent>
          <Grid cols={2} gap={3}>
            <QueueStat label="Pending" value={queue.PENDING} color="text-blue-600" />
            <QueueStat label="Running" value={queue.RUNNING} color="text-yellow-600" />
            <QueueStat label="Completed" value={queue.COMPLETED} color="text-green-600" />
            <QueueStat label="Failed" value={queue.FAILED} color="text-red-600" />
          </Grid>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Performance</CardTitle>
          <CardDescription>Recent processing statistics</CardDescription>
        </CardHeader>
        <CardContent>
          <Stack gap={2}>
            <Heading level="page">
              {formatDuration(averageProcessingMs)}
            </Heading>
            <Text variant="secondary">
              {totalJobsSucceeded.toLocaleString()} succeeded | {totalJobsFailed.toLocaleString()} failed
            </Text>
            <Text variant="help">
              {totalJobsProcessed.toLocaleString()} jobs processed overall
            </Text>
          </Stack>
        </CardContent>
      </Card>
    </Grid>
  )
}

function QueueStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <Stack gap={0}>
      <Text variant="body" className={color}>{value}</Text>
      <Text variant="help">{label}</Text>
    </Stack>
  )
}
