import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { agentManagementService } from '@/lib/services/agent-management.service'
import { PageHeader } from '@/components/page-header'
import { Stack } from '@/components/layout'
import { InfoBox } from '@/components/info-box'
import Link from 'next/link'
import { DashboardSettings } from './_components/dashboard-settings'
import type { MetricTimeframe } from '@/lib/db/queries/agent-tasks'

export const dynamic = 'force-dynamic'

interface DashboardPageProps {
  searchParams: Promise<{ timeframe?: string }>
}

const VALID_TIMEFRAMES: MetricTimeframe[] = ['24h', '7d', '30d', 'all']

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const session = await requireWorkspaceAdmin()
  const params = await searchParams

  // Validate and default timeframe
  const timeframe: MetricTimeframe = VALID_TIMEFRAMES.includes(params.timeframe as MetricTimeframe)
    ? (params.timeframe as MetricTimeframe)
    : '24h'

  const dashboard = await agentManagementService.getAgentDashboard(session.workspaceId, timeframe)

  // Not configured - show setup prompt
  if (dashboard.status === 'not_configured') {
    return (
      <Stack gap={6} maxWidth="narrow">
        <PageHeader
          title="Dashboard"
          description="Agent health and activity overview."
        />
        <InfoBox variant="muted">
          <p className="text-sm">
            Generate an API key to enable background sync and AI suggestions.{' '}
            <Link
              href="/settings/agents/install"
              className="font-medium hover:underline underline-offset-4"
            >
              View setup guide
            </Link>
          </p>
        </InfoBox>
      </Stack>
    )
  }

  return (
    <Stack gap={6} maxWidth="narrow">
      <PageHeader
        title="Dashboard"
        description="Agent health and activity overview."
      />
      <DashboardSettings
        status={dashboard.status}
        lastHeartbeat={dashboard.lastHeartbeat}
        keyPrefix={dashboard.agent?.key_prefix}
        taskStats={dashboard.taskStats}
        activityData={dashboard.activityData}
        timeframe={timeframe}
      />
    </Stack>
  )
}
