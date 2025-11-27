import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth/guards'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { getAdoConfiguration } from '@/lib/db/queries/settings'
import { getCurrentOnboardingStep } from '@/lib/db/queries/onboarding'
import { getSetupStatus } from '@/lib/onboarding/status'
import { Onboarding } from './onboarding'

export default async function OnboardingPage() {
  const session = await requireAuth()
  const supabase = await createServerSupabaseClient()

  // Get user to check profile completion
  const { data: { user } } = await supabase.auth.getUser()

  // Determine starting step based on state
  let initialStepId: string | undefined
  let workspaceId: string | null = null
  let adoConfig: Awaited<ReturnType<typeof getAdoConfiguration>> = null

  // Check if profile is complete
  const hasName = user?.user_metadata?.name
  const hasUsername = user?.user_metadata?.username
  if (!hasName || !hasUsername) {
    initialStepId = 'profile'
  } else {
    // Check if workspace exists
    workspaceId = await getCurrentWorkspaceId()
    if (!workspaceId) {
      initialStepId = 'workspace'
    } else {
      // Fetch ADO configuration to validate step completion
      adoConfig = await getAdoConfiguration(workspaceId)

      // Check if user has a saved step in database
      const currentStep = await getCurrentOnboardingStep(workspaceId)

      if (currentStep) {
        // User has a saved step - restore wizard state
        initialStepId = currentStep
      } else {
        // No saved step - use the registry to determine the next step
        const setupStatus = await getSetupStatus(workspaceId)
        initialStepId = setupStatus.nextStepId || 'ado-connection'
      }
    }
  }

  return (
    <Onboarding
      initialStepId={initialStepId}
      workspaceId={workspaceId || ''}
      initialConfig={adoConfig}
    />
  )
}
