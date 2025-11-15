import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth/guards'
import { getCurrentOrganizationId } from '@/lib/organization/context'
import { isSetupComplete } from '@/lib/onboarding/status'
import { getCurrentOnboardingStep } from '@/lib/db/queries/organizations'
import { OrgPermissions } from '@/lib/permissions'
import { SetupHeader } from '@/components/setup-header'

/**
 * Onboarding Route Group Layout
 *
 * This layout wraps routes for authenticated users in the onboarding process.
 * It implements a "reverse guard" that redirects completed users AWAY.
 *
 * Flow: login → (onboarding)/onboarding → (app)/review
 */
export default async function OnboardingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireAuth()
  const organizationId = await getCurrentOrganizationId()

  // CRITICAL FIX: Only redirect if setup is TRULY complete
  // Check both: (1) all required steps done AND (2) no active onboarding step in DB
  if (organizationId && OrgPermissions.isAdmin(session.organizationRole)) {
    const setupComplete = await isSetupComplete(organizationId)
    const currentOnboardingStep = await getCurrentOnboardingStep(organizationId)

    console.log('[OnboardingLayout] Setup check:', { setupComplete, currentOnboardingStep })

    // Only redirect if setup complete AND no onboarding step active
    if (setupComplete && !currentOnboardingStep) {
      console.log('[OnboardingLayout] Setup fully complete - redirecting to /review')
      redirect('/review') // Setup complete, go to main app
    }
  }

  // Minimal layout with logout option
  return (
    <>
      <SetupHeader />
      <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-neutral-50 p-4 sm:p-6">
        {children}
      </div>
    </>
  )
}
