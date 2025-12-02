import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { setupService } from '@shared/services/setup.service'
import { getScopeRulesConfig, getWorkItemTypeRulesConfig } from '@/lib/db/queries/settings'
import { PageHeader } from '@/components/page-header'
import { Stack } from '@/components/layout'
import { InfoBox } from '@/components/info-box'
import { ScopeSettings } from './_components/scope-settings'

export const dynamic = 'force-dynamic'

export default async function ScopePage() {
  const session = await requireWorkspaceAdmin()

  const [config, workItemTypeRules, scopeRules] = await Promise.all([
    setupService.getConfiguration(session.workspaceId),
    getWorkItemTypeRulesConfig(session.workspaceId),
    getScopeRulesConfig(session.workspaceId),
  ])

  const isConnected = !!config

  return (
    <Stack gap={6} maxWidth="narrow">
      <PageHeader
        title="Scope"
        description="Define which work items to include in reviews by type and area path."
      />

      {!isConnected && (
        <InfoBox variant="warning" showIcon>
          Connect to Azure DevOps first to configure scope settings.
        </InfoBox>
      )}

      <ScopeSettings
        isConnected={isConnected}
        initialWorkItemTypeRules={workItemTypeRules}
        initialScopeRules={scopeRules}
      />
    </Stack>
  )
}
