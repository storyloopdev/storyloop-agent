import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth/guards'
import { TopBar } from '@/components/top-bar'
import { OrganizationOnboarding } from '@/components/layout/organization-onboarding'
import { listMyOrganizations } from '@/app/(app)/organizations/actions'
import { getCurrentOrganizationId } from '@/lib/organization/context'
import { findOrganizationById } from '@/lib/db/queries/organizations'
import { isSetupComplete } from '@/lib/onboarding/status'
import { registerDefaultSteps } from '@/lib/onboarding/steps'

// Register steps on module load
registerDefaultSteps()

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
        />
        <OrganizationOnboarding />
      </>
    )
  }

  // If organization exists but setup is incomplete, redirect to onboarding
  if (currentOrgId && session.role === 'ADMIN') {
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
      />
      {children}
    </>
  )
}
