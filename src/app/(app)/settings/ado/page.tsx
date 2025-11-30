import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { setupService } from '@shared/services/setup.service'
import { getReviewFieldsConfig, getMetadataFieldsConfig, getScopeRulesConfig, getExclusionsConfig, getWorkItemTypeRulesConfig } from '@/lib/db/queries/settings'
import { PageHeader } from '@/components/page-header'
import { InfoBox } from '@/components/info-box'
import { Stack } from '@/components/layout'
import ADOConfigTab from '../tabs/ado-config-tab'

export const dynamic = 'force-dynamic'

export default async function ADOSettingsPage() {
  const session = await requireWorkspaceAdmin()

  const [config, workItemTypeRules, scopeRules, reviewFields, metadataFields, exclusions] = await Promise.all([
    setupService.getConfiguration(session.workspaceId),
    getWorkItemTypeRulesConfig(session.workspaceId),
    getScopeRulesConfig(session.workspaceId),
    getReviewFieldsConfig(session.workspaceId),
    getMetadataFieldsConfig(session.workspaceId),
    getExclusionsConfig(session.workspaceId),
  ])
  const isConfigured = await setupService.isADOConfigured(session.workspaceId)

  return (
    <Stack gap={8}>
      <PageHeader
        title="Azure DevOps"
        description="Connect your Azure DevOps project and choose the metadata reviewers see during reviews."
      />

      {!isConfigured && (
        <InfoBox variant="info">
          Enter your Azure DevOps organization, project, and personal access token to start syncing work items.
        </InfoBox>
      )}

      <ADOConfigTab
        config={config}
        initialWorkItemTypeRules={workItemTypeRules}
        initialScopeRules={scopeRules}
        initialReviewFields={reviewFields}
        initialMetadataFields={metadataFields}
        initialExclusions={exclusions}
      />
    </Stack>
  )
}
