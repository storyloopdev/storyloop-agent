import { requireWorkspaceAdmin } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { agentManagementService } from '@/lib/services/agent-management.service'
import { Button } from '@/components/button'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { SetupFlow } from '../setup-flow'

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: Promise<{ apiKey?: string }>
}

export default async function AgentInstallPage({ searchParams }: PageProps) {
  await requireWorkspaceAdmin()
  const workspaceId = await getCurrentWorkspaceId()
  const params = await searchParams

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

  // Check if we have a new API key from rotation
  const newApiKey = params.apiKey || null

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Header with back button */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          asChild
          className="gap-2"
        >
          <Link href="/settings/agents">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </Button>
      </div>

      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Agent Installation</h1>
        <p className="text-sm text-neutral-600 mt-1">
          {newApiKey ? 'Ready to install with new API key' : 'Install agent on additional machines or reinstall'}
        </p>
      </div>

      {/* Setup Flow */}
      <SetupFlow
        apiUrl={apiUrl}
        version={version}
        downloadUrl={downloadUrl}
        checksumUrl={checksumUrl}
        existingApiKey={newApiKey}
        showKeyRotationNotice={!newApiKey}
        hasExistingKey={!!dashboard.agent?.key_prefix}
        keyPrefix={dashboard.agent?.key_prefix}
        workspaceId={workspaceId}
      />
    </div>
  )
}
