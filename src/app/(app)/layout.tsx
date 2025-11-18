import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth/guards'
import { TopBar } from '@/components/top-bar'
import { listMyOrganizations } from '@/app/(app)/organizations/actions'
import { getCurrentOrganizationId } from '@/lib/organization/context'
import { findOrganizationById } from '@/lib/db/queries/organizations'
import { OrgPermissions } from '@/lib/permissions'
import { createLogger, sanitizeForLog } from '@/lib/logger'

const logger = createLogger({ module: 'app-layout' })

// Layout needs to be dynamic due to auth checks and org context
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
    organizationId: session.organizationId,
    role: session.organizationRole,
  }))

  // If session has no organization, user needs to complete onboarding
  if (!session.organizationId) {
    logger.debug('No organization in session - redirecting to /onboarding')
    redirect('/onboarding')
  }

  // Fetch organizations and current organization
  const organizationsResult = await listMyOrganizations()
  const organizations = organizationsResult?.data?.organizations || []

  logger.debug('Organizations loaded', {
    count: organizations.length,
    orgNames: organizations.map(o => o.name),
  })

  // Defensive check - should never happen due to session check above
  if (organizations.length === 0) {
    logger.debug('No organizations - redirecting to /onboarding')
    redirect('/onboarding')
  }

  const currentOrgId = await getCurrentOrganizationId()
  const currentOrg = currentOrgId ? await findOrganizationById(currentOrgId) : null

  logger.debug('Current organization', {
    hasCurrentOrg: !!currentOrg,
    isAdmin: OrgPermissions.isAdmin(session.organizationRole),
  })

  // Redirect incomplete admins to onboarding wizard
  // This is safe now - onboarding is in different route group, no infinite loops
  if (currentOrgId && OrgPermissions.isAdmin(session.organizationRole)) {
    const { isSetupComplete } = await import('@/lib/onboarding/status')
    const setupComplete = await isSetupComplete(currentOrgId)
    logger.debug('Setup completion check', { setupComplete })
    if (!setupComplete) {
      logger.debug('Setup NOT complete - redirecting to /onboarding')
      redirect('/onboarding')
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar
        organizations={organizations}
        currentOrganization={currentOrg ? {
          id: currentOrg.id,
          name: currentOrg.name,
          slug: currentOrg.slug,
        } : undefined}
        userOrganizationRole={session.organizationRole}
      />
      {children}
    </div>
  )
}
