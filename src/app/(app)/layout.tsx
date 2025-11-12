import { requireAuth } from '@/lib/auth/guards'
import { TopBar } from '@/components/top-bar'
import { OrganizationOnboarding } from '@/components/layout/organization-onboarding'
import { listMyOrganizations } from '@/app/(app)/organizations/actions'
import { getCurrentOrganizationId } from '@/lib/organization/context'
import { findOrganizationById } from '@/lib/db/queries/organizations'

export const dynamic = 'force-dynamic'

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireAuth()

  // Fetch organizations and current organization
  const organizationsResult = await listMyOrganizations()
  const organizations = organizationsResult?.data?.organizations || []

  const currentOrgId = await getCurrentOrganizationId()
  const currentOrg = currentOrgId ? await findOrganizationById(currentOrgId) : null

  // If user has no organizations, show onboarding
  const hasNoOrganizations = organizations.length === 0

  return (
    <>
      <TopBar
        organizations={organizations}
        currentOrganization={currentOrg ? {
          id: currentOrg.id,
          name: currentOrg.name,
          slug: currentOrg.slug,
        } : undefined}
      />
      {hasNoOrganizations ? (
        <OrganizationOnboarding />
      ) : (
        children
      )}
    </>
  )
}
