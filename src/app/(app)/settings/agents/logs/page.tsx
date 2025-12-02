import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { agentManagementService } from '@/lib/services/agent-management.service'
import { PageHeader } from '@/components/page-header'
import { Stack } from '@/components/layout'
import { InfoBox } from '@/components/info-box'
import Link from 'next/link'
import { LogsSettings } from './_components/logs-settings'

export const dynamic = 'force-dynamic'

export default async function LogsPage() {
  const session = await requireWorkspaceAdmin()
  const dashboard = await agentManagementService.getAgentDashboard(session.workspaceId)

  // Not configured - show setup prompt
  if (dashboard.status === 'not_configured') {
    return (
      <Stack gap={6} maxWidth="large">
        <PageHeader
          title="Logs"
          description="View agent activity and diagnostic logs."
        />
        <InfoBox variant="muted">
          <p className="text-sm">
            Configure an agent to start capturing logs.{' '}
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
    <Stack gap={6} maxWidth="large">
      <PageHeader
        title="Logs"
        description="View agent activity and diagnostic logs."
      />
      <LogsSettings workspaceId={session.workspaceId} />
    </Stack>
  )
}
