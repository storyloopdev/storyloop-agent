import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { setupService } from '@shared/services/setup.service'
import { getReviewFieldsConfig, getMetadataFieldsConfig } from '@/lib/db/queries/settings'
import { PageHeader } from '@/components/page-header'
import { Stack } from '@/components/layout'
import { InfoBox } from '@/components/info-box'
import { FieldsSettings } from './_components/fields-settings'

export const dynamic = 'force-dynamic'

export default async function FieldsPage() {
  const session = await requireWorkspaceAdmin()

  const [config, reviewFields, metadataFields] = await Promise.all([
    setupService.getConfiguration(session.workspaceId),
    getReviewFieldsConfig(session.workspaceId),
    getMetadataFieldsConfig(session.workspaceId),
  ])

  const isConnected = !!config

  return (
    <Stack gap={6} maxWidth="narrow">
      <PageHeader
        title="Review"
        description="Configure which Azure DevOps fields reviewers will validate and see as context."
      />

      {!isConnected && (
        <InfoBox variant="warning" showIcon>
          Connect to Azure DevOps first to configure field settings.
        </InfoBox>
      )}

      <FieldsSettings
        isConnected={isConnected}
        initialReviewFields={reviewFields}
        initialMetadataFields={metadataFields}
      />
    </Stack>
  )
}
