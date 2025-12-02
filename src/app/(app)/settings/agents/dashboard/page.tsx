import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { agentManagementService } from '@/lib/services/agent-management.service'
import { PageHeader } from '@/components/page-header'
import { Stack } from '@/components/layout'
import { InfoBox } from '@/components/info-box'
import Link from 'next/link'
import { DashboardSettings } from './_components/dashboard-settings'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const session = await requireWorkspaceAdmin()
  const dashboard = await agentManagementService.getAgentDashboard(session.workspaceId)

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
      />
    </Stack>
  )
}
