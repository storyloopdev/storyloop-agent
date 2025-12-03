import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { queueOperationsService } from '@/lib/services/queue-operations.service'
import { agentManagementService } from '@/lib/services/agent-management.service'
import { PageHeader } from '@/components/page-header'
import { Stack } from '@/components/layout'
import { InfoBox } from '@/components/info-box'
import Link from 'next/link'
import { QueueActionsSettings } from './_components/queue-actions-settings'

export const dynamic = 'force-dynamic'

export default async function ActionsPage() {
  const session = await requireWorkspaceAdmin()
  const dashboard = await agentManagementService.getAgentDashboard(session.workspaceId)

  // Not configured - show setup prompt
  if (dashboard.status === 'not_configured') {
    return (
      <Stack gap={6} maxWidth="narrow">
        <PageHeader
          title="Actions"
          description="Queue management operations."
        />
        <InfoBox variant="muted">
          <p className="text-sm">
            Generate an API key to enable queue management.{' '}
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

  const queueStats = await queueOperationsService.getQueueStats(session.workspaceId)

  return (
    <Stack gap={6} maxWidth="narrow">
      <PageHeader
        title="Actions"
        description="Queue management operations."
      />
      <QueueActionsSettings
        queueStats={{
          pending: queueStats.pending,
          failed: queueStats.failed,
        }}
      />
    </Stack>
  )
}
