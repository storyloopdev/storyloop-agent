import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { agentManagementService } from '@/lib/services/agent-management.service'
import { getReviewFieldsConfig } from '@/lib/db/queries/settings'
import { PageHeader } from '@/components/page-header'
import { Stack } from '@/components/layout'
import { InfoBox } from '@/components/info-box'
import Link from 'next/link'
import { ExclusionsSettings } from './_components/exclusions-settings'

export const dynamic = 'force-dynamic'

export default async function WorkersExclusionsPage() {
  const session = await requireWorkspaceAdmin()

  const [dashboard, reviewFields] = await Promise.all([
    agentManagementService.getAgentDashboard(session.workspaceId),
    getReviewFieldsConfig(session.workspaceId),
  ])

  // Not configured - show setup prompt
  if (dashboard.status === 'not_configured') {
    return (
      <Stack gap={6} maxWidth="narrow">
        <PageHeader
          title="Exclusions"
          description="Configure rules to skip work items during sync."
        />
        <InfoBox variant="muted">
          <p className="text-sm">
            Generate an API key to configure exclusion rules.{' '}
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
        title="Exclusions"
        description="Configure rules to skip work items during sync."
      />
      <ExclusionsSettings
        workspaceId={session.workspaceId}
        reviewFields={reviewFields}
        exclusionRules={dashboard.workerSettings.filter?.exclusion_rules ?? []}
      />
    </Stack>
  )
}
