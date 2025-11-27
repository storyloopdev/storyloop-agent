import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { agentManagementService } from '@/lib/services/agent-management.service'
import { PageShell, Stack } from '@/components/layout'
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

  // Get agent dashboard data for version info
  const dashboard = await agentManagementService.getAgentDashboard(workspaceId)

  // Configuration for the setup flow
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'
  const version = dashboard.versionInfo.recommendedVersion?.version || '1.0.0'
  const downloadUrl = dashboard.versionInfo.recommendedVersion?.binary_url ||
    `https://github.com/r-wa/adno-agent/releases/download/v${version}/adno-agent-windows-x64.exe`
  const checksumUrl = `${downloadUrl}.sha256`

  return (
    <PageShell maxWidth="wide" padding="none">
      <Stack gap={6}>
        <Button variant="ghost" size="sm" asChild>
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
        />
      </Stack>
    </PageShell>
  )
}
