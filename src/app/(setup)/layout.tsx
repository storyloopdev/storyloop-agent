import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth/guards'
import { getCurrentOrganizationId } from '@/lib/organization/context'
import { isSetupComplete } from '@/lib/onboarding/status'
import { OrgPermissions } from '@/lib/permissions'
import { SetupHeader } from '@/components/setup-header'

export const dynamic = 'force-dynamic'

/**
 * Setup Route Group Layout
 *
 * This layout wraps routes for authenticated users who are in the setup process.
 * It implements a "reverse guard" that redirects completed users AWAY.
 *
 * Flow: (auth) → complete-profile → (setup)/organization → (setup) → (app)
 *       login → profile → org setup → wizard → review
 */
export default async function SetupLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireAuth()
  const organizationId = await getCurrentOrganizationId()

  // Redirect completed users AWAY from setup routes
  if (organizationId && OrgPermissions.isAdmin(session.organizationRole)) {
    const setupComplete = await isSetupComplete(organizationId)
    console.log('[SetupLayout] isSetupComplete:', setupComplete)
    if (setupComplete) {
      console.log('[SetupLayout] Setup complete - redirecting to /review')
      redirect('/review') // Setup complete, go to main app
    }
  }

  // Minimal layout for setup flows with logout option
  return (
    <>
      <SetupHeader />
      {children}
    </>
  )
}
