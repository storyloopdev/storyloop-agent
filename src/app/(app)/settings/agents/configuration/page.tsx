import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { agentManagementService } from '@/lib/services/agent-management.service'
import { PageHeader } from '@/components/page-header'
import { Stack } from '@/components/layout'
import { InfoBox } from '@/components/info-box'
import Link from 'next/link'
import { ConfigurationSettings } from './_components/configuration-settings'

export const dynamic = 'force-dynamic'

export default async function ConfigurationPage() {
  const session = await requireWorkspaceAdmin()
  const dashboard = await agentManagementService.getAgentDashboard(session.workspaceId)

  // Not configured - show setup prompt
  if (dashboard.status === 'not_configured') {
    return (
      <Stack gap={6} maxWidth="narrow">
        <PageHeader
          title="Configuration"
          description="Agent settings and intervals."
        />
        <InfoBox variant="muted">
          <p className="text-sm">
            Generate an API key to configure agent settings.{' '}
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
        title="Configuration"
        description="Agent settings and intervals."
      />
      <ConfigurationSettings
        workspaceId={session.workspaceId}
        currentConfig={dashboard.agentConfig}
        agentEnabled={dashboard.agent?.enabled ?? true}
      />
    </Stack>
  )
}
