import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { agentManagementService } from '@/lib/services/agent-management.service'
import { Stack } from '@/components/layout'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/button'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { SetupFlow } from '../setup-flow'

export const dynamic = 'force-dynamic'

export default async function AgentInstallPage() {
  await requireWorkspaceAdmin()
  const workspaceId = await getCurrentWorkspaceId()

  if (!workspaceId) {
    throw new Error('No workspace selected')
  }

  // Get agent dashboard data for version info and existing key
  const dashboard = await agentManagementService.getAgentDashboard(workspaceId)

  // Configuration for the setup flow
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'
  const version = dashboard.versionInfo.recommendedVersion?.version || '1.0.0'
  const downloadUrl = dashboard.versionInfo.recommendedVersion?.binary_url ||
    `https://github.com/r-wa/adno-agent/releases/download/v${version}/adno-agent-windows-x64.exe`
  const checksumUrl = `${downloadUrl}.sha256`

  // Check if an API key already exists
  const existingKeyPrefix = dashboard.agent?.key_prefix ?? null

  return (
    <Stack gap={6}>
      <Button variant="ghost" size="sm" asChild className="self-start">
        <Link href="/settings/agents">
          <ArrowLeft />
          Back to Dashboard
        </Link>
      </Button>

      <PageHeader
        level="page"
        title="Agent Installation"
        description="Install the workspace agent to enable background processing"
      />

      <SetupFlow
        apiUrl={apiUrl}
        version={version}
        downloadUrl={downloadUrl}
        checksumUrl={checksumUrl}
        workspaceId={workspaceId}
        existingKeyPrefix={existingKeyPrefix}
      />
    </Stack>
  )
}
