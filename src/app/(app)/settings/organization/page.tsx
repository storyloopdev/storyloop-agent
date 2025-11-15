import { requireOrgAdmin } from '@/lib/auth/guards'
import { OrganizationSettingsClient } from './organization-settings-client'
import { getCurrentOrganizationId } from '@/lib/organization/context'
import { findOrganizationById } from '@/lib/db/queries/organizations'

export const dynamic = 'force-dynamic'

export default async function OrganizationSettingsPage() {
  await requireOrgAdmin()

  // Fetch current organization details
  const currentOrgId = await getCurrentOrganizationId()
  const organization = currentOrgId ? await findOrganizationById(currentOrgId) : null

  if (!organization) {
    return (
      <div className="w-full">
        <div className="text-center py-8">
          <p className="text-muted-foreground">Organization not found</p>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full">
      <OrganizationSettingsClient
        initialName={organization.name}
      />
    </div>
  )
}
