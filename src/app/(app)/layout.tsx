import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth/guards'
import { TopBar } from '@/components/top-bar'
import { SiteFooter } from '@/components/site-footer'
import { listMyWorkspaces } from '@/app/(app)/workspaces/actions'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { findWorkspaceById } from '@/lib/db/queries/workspaces'
import { WorkspacePermissions } from '@/lib/permissions'
import { createLogger, sanitizeForLog } from '@/lib/logger'

const logger = createLogger({ module: 'app-layout' })

// Layout needs to be dynamic due to auth checks and workspace context
// However, we can optimize by using cache() for stable data where possible
export const dynamic = 'force-dynamic'

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireAuth()

  logger.debug('Session loaded', sanitizeForLog({
    userId: session.user.id,
    email: session.user.email,
    workspaceId: session.workspaceId,
    role: session.workspaceRole,
  }))

  // If session has no workspace, user needs to complete onboarding
  if (!session.workspaceId) {
    logger.debug('No workspace in session - redirecting to /onboarding')
    redirect('/onboarding')
  }

  // Fetch workspaces and current workspace
  const workspacesResult = await listMyWorkspaces()
  const workspaces = workspacesResult?.data?.workspaces || []

  logger.debug('Workspaces loaded', {
    count: workspaces.length,
    workspaceNames: workspaces.map(w => w.name),
  })

  // Defensive check - should never happen due to session check above
  if (workspaces.length === 0) {
    logger.debug('No workspaces - redirecting to /onboarding')
    redirect('/onboarding')
  }

  const currentWorkspaceId = await getCurrentWorkspaceId()
  const currentWorkspace = currentWorkspaceId ? await findWorkspaceById(currentWorkspaceId) : null

  logger.debug('Current workspace', {
    hasCurrentWorkspace: !!currentWorkspace,
    isAdmin: WorkspacePermissions.isAdmin(session.workspaceRole),
  })

  // Redirect users with incomplete setup to onboarding wizard
  // This is safe now - onboarding is in different route group, no infinite loops
  if (currentWorkspaceId) {
    const { isSetupComplete } = await import('@/lib/onboarding/status')
    const setupComplete = await isSetupComplete(currentWorkspaceId)
    logger.debug('Setup completion check', { setupComplete })
    if (!setupComplete) {
      logger.debug('Setup NOT complete - redirecting to /onboarding')
      redirect('/onboarding')
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar
        workspaces={workspaces}
        currentWorkspace={currentWorkspace ? {
          id: currentWorkspace.id,
          name: currentWorkspace.name,
          slug: currentWorkspace.slug,
        } : undefined}
        userWorkspaceRole={session.workspaceRole}
      />
      <main className="flex-1 bg-neutral-50">{children}</main>
      <SiteFooter />
    </div>
  )
}
