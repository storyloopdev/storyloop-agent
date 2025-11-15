import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth/guards'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getCurrentOrganizationId } from '@/lib/organization/context'
import { getAdoConfiguration } from '@/lib/db/queries/settings'
import { getCurrentOnboardingStep } from '@/lib/db/queries/organizations'
import { getSetupStatus } from '@/lib/onboarding/status'
import { OnboardingClient } from './onboarding-client'

export default async function OnboardingPage() {
  const session = await requireAuth()
  const supabase = await createServerSupabaseClient()

  // Get user to check profile completion
  const { data: { user } } = await supabase.auth.getUser()

  // Determine starting step based on state
  let initialStepId: string | undefined
  let organizationId: string | null = null
  let adoConfig: Awaited<ReturnType<typeof getAdoConfiguration>> = null

  // Check if profile is complete
  const hasName = user?.user_metadata?.name
  const hasUsername = user?.user_metadata?.username
  if (!hasName || !hasUsername) {
    initialStepId = 'profile'
  } else {
    // Check if organization exists
    organizationId = await getCurrentOrganizationId()
    if (!organizationId) {
      initialStepId = 'organization'
    } else {
      // Fetch ADO configuration to validate step completion
      adoConfig = await getAdoConfiguration(organizationId)
      console.log('[OnboardingPage] adoConfig:', {
        hasConfig: !!adoConfig,
        organization: adoConfig?.organization,
        project: adoConfig?.project,
        hasMetadata: adoConfig?.metadata_fields?.length,
      })

      // CRITICAL FIX: Use consistent step calculation logic from registry
      // First check if user has a saved step in database
      const currentStep = await getCurrentOnboardingStep(organizationId)
      console.log('[OnboardingPage] currentStep from DB:', currentStep)

      if (currentStep) {
        // User has a saved step - restore wizard state
        initialStepId = currentStep
      } else {
        // No saved step - use the registry to determine the next step
        // This ensures server and client use the same logic
        const setupStatus = await getSetupStatus(organizationId)
        console.log('[OnboardingPage] Setup status:', {
          completedSteps: setupStatus.completedSteps,
          nextStepId: setupStatus.nextStepId
        })

        // Use the registry's calculated next step
        initialStepId = setupStatus.nextStepId || 'ado-connection'
      }
    }
  }

  return (
    <OnboardingClient
      initialStepId={initialStepId}
      organizationId={organizationId || ''}
      initialConfig={adoConfig}
    />
  )
}
