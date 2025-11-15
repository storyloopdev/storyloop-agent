import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth/guards'
import { TopBar } from '@/components/top-bar'
import { listMyOrganizations } from '@/app/(app)/organizations/actions'
import { getCurrentOrganizationId } from '@/lib/organization/context'
import { findOrganizationById } from '@/lib/db/queries/organizations'
import { OrgPermissions } from '@/lib/permissions'

// Layout needs to be dynamic due to auth checks and org context
// However, we can optimize by using cache() for stable data where possible
export const dynamic = 'force-dynamic'

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireAuth()

  console.log('[AppLayout] Session:', {
    userId: session.user.id,
    email: session.user.email,
    organizationId: session.organizationId,
    role: session.organizationRole,
  })

  // If session has no organization, user needs to complete onboarding
  if (!session.organizationId) {
    console.log('[AppLayout] No organization in session - redirecting to /onboarding')
    redirect('/onboarding')
  }

  // Fetch organizations and current organization
  const organizationsResult = await listMyOrganizations()
  const organizations = organizationsResult?.data?.organizations || []

  console.log('[AppLayout] Organizations:', {
    count: organizations.length,
    orgs: organizations.map(o => ({ id: o.id, name: o.name, role: o.role })),
  })

  // Defensive check - should never happen due to session check above
  if (organizations.length === 0) {
    console.log('[AppLayout] No organizations - redirecting to /onboarding')
    redirect('/onboarding')
  }

  const currentOrgId = await getCurrentOrganizationId()
  const currentOrg = currentOrgId ? await findOrganizationById(currentOrgId) : null

  console.log('[AppLayout] Current organization:', {
    currentOrgId,
    hasCurrentOrg: !!currentOrg,
    isAdmin: OrgPermissions.isAdmin(session.organizationRole),
  })

  // Redirect incomplete admins to setup wizard (setup route group)
  // This is safe now - setup is in different route group, no infinite loops
  if (currentOrgId && OrgPermissions.isAdmin(session.organizationRole)) {
    const { isSetupComplete } = await import('@/lib/onboarding/status')
    const setupComplete = await isSetupComplete(currentOrgId)
    console.log('[AppLayout] isSetupComplete:', setupComplete)
    if (!setupComplete) {
      console.log('[AppLayout] Setup NOT complete - redirecting to /setup')
      redirect('/setup')
    }
  }

  return (
    <>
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
    </>
  )
}
