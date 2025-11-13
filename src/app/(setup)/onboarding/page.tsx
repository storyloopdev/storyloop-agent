import { requireAuth } from '@/lib/auth/guards'
import { getCurrentOrganizationId } from '@/lib/organization/context'
import { OnboardingClient } from './onboarding-client'
import { registerDefaultSteps } from '@/lib/onboarding/steps'
import { setupService } from '@shared/services/setup.service'

// Register steps on module load
registerDefaultSteps()

export const dynamic = 'force-dynamic'

export default async function OnboardingPage() {
  const session = await requireAuth()
  const organizationId = await getCurrentOrganizationId()

  if (!organizationId) {
    // Should not happen - organization onboarding gate should handle this
    throw new Error('No organization context')
  }

  // Fetch configuration on server side
  const config = await setupService.getConfiguration(organizationId)

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-neutral-50 py-12 px-4">
      <OnboardingClient organizationId={organizationId} initialConfig={config} />
    </div>
  )
}

