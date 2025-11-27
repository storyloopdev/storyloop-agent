import { BotIcon } from 'lucide-react'
import type { Database } from '@/lib/db/database.types'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/card'
import { Badge } from '@/components/badge'
import { EmptyState } from '@/components/empty-state'
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from '@/components/table'
import { Text } from '@/components/typography/text'

type Agent = Database['public']['Tables']['agents']['Row']

interface AgentWorkersTableProps {
  agents: Agent[]
}

const formatDateTime = (date: Date | null): string => {
  if (!date) return 'Never'

  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date))
}

export function AgentWorkersTable({ agents }: AgentWorkersTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Active Workers</CardTitle>
        <CardDescription>Real-time view of registered workers for this agent type</CardDescription>
      </CardHeader>
      <CardContent>
        {agents.length === 0 ? (
          <EmptyState
            icon={<BotIcon />}
            title="No workers registered"
            description="No workers have registered for this agent type yet."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Worker ID</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Jobs Processed</TableHead>
                <TableHead>Avg Duration</TableHead>
                <TableHead>Last Heartbeat</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {agents.map((agent) => (
                <TableRow key={agent.worker_id}>
                  <TableCell className="font-mono text-xs">{agent.worker_id}</TableCell>
                  <TableCell>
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
                  </TableCell>
                  <TableCell>
                    <Text variant="help">Active</Text>
                  </TableCell>
                  <TableCell>N/A</TableCell>
                  <TableCell>
                    <Text variant="help">
                      {formatDateTime(agent.last_heartbeat_at ? new Date(agent.last_heartbeat_at) : null)}
                    </Text>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
