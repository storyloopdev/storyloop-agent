import Link from 'next/link'
import { ActivityIcon, ArrowLeftIcon } from 'lucide-react'
import type { Database } from '@/lib/db/database.types'
import { Stack, Inline } from '@/components/layout'
import { Badge } from '@/components/badge'
import { Button } from '@/components/button'
import { Heading } from '@/components/typography/heading'
import { Text } from '@/components/typography/text'

type AgentType = Database['public']['Enums']['agent_type']

const formatAgentType = (type: AgentType): string => {
  switch (type) {
    case 'SUGGESTION':
      return 'AI Writing Assistant'
    case 'FETCHER':
      return 'Work Item Importer'
    case 'APPLY':
      return 'Approval Tracker'
    default:
      return type
  }
}

const getAgentDescription = (type: AgentType): string => {
  switch (type) {
    case 'SUGGESTION':
      return 'Analyzes work items with low suggestion scores and generates improvements for titles, descriptions, and acceptance criteria.'
    case 'FETCHER':
      return 'Synchronizes work items from your Azure DevOps project to the local database, keeping your review queue up-to-date.'
    case 'APPLY':
      return 'Monitors voting activity on suggestions, tracks consensus thresholds, and awards points to reviewers for approved suggestions.'
    default:
      return 'No description available'
  }
}

interface AgentDetailHeaderProps {
  type: AgentType
}

export function AgentDetailHeader({ type }: AgentDetailHeaderProps) {
  return (
    <header className="flex flex-col gap-4 border-b border-neutral-200 pb-6 md:flex-row md:items-center md:justify-between">
      <Stack gap={2}>
        <Inline gap={2}>
          <ActivityIcon className="h-5 w-5 text-neutral-500" />
          <Heading level="section">
            {formatAgentType(type)}
          </Heading>
          <Badge variant="secondary">{type}</Badge>
        </Inline>
        <Text variant="secondary">
          {getAgentDescription(type)}
        </Text>
        <Text variant="help">
          Monitor worker health, queue metrics, and recent job activity for this agent type.
        </Text>
      </Stack>
      <div className="shrink-0">
        <Button asChild variant="outline">
          <Link href="/settings/agents" className="gap-2">
            <ArrowLeftIcon className="h-4 w-4" />
            Back to Agents
          </Link>
        </Button>
      </div>
    </header>
  )
}
