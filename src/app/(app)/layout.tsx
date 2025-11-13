import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth/guards'
import { TopBar } from '@/components/top-bar'
import { OrganizationOnboarding } from '@/components/layout/organization-onboarding'
import { listMyOrganizations } from '@/app/(app)/organizations/actions'
import { getCurrentOrganizationId } from '@/lib/organization/context'
import { findOrganizationById } from '@/lib/db/queries/organizations'
import { OrgPermissions } from '@/lib/permissions'

export const dynamic = 'force-dynamic'

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireAuth()

  // Fetch organizations and current organization
  const organizationsResult = await listMyOrganizations()
  const organizations = organizationsResult?.data?.organizations || []

  const currentOrgId = await getCurrentOrganizationId()
  const currentOrg = currentOrgId ? await findOrganizationById(currentOrgId) : null

  // If user has no organizations, show organization onboarding
  const hasNoOrganizations = organizations.length === 0

  if (hasNoOrganizations) {
    return (
      <>
        <TopBar
          organizations={organizations}
          currentOrganization={undefined}
          userOrganizationRole={null}
        />
        <OrganizationOnboarding />
      </>
    )
  }

  // Redirect incomplete admins to onboarding (setup route group)
  // This is safe now - onboarding is in different route group, no infinite loops
  if (currentOrgId && OrgPermissions.isAdmin(session.organizationRole)) {
    const { isSetupComplete } = await import('@/lib/onboarding/status')
    const setupComplete = await isSetupComplete(currentOrgId)
    if (!setupComplete) {
      redirect('/onboarding')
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
