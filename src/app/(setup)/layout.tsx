import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth/guards'
import { getCurrentOrganizationId } from '@/lib/organization/context'
import { isSetupComplete } from '@/lib/onboarding/status'
import { OrgPermissions } from '@/lib/permissions'
import { registerDefaultSteps } from '@/lib/onboarding/steps'

// Register steps on module load
registerDefaultSteps()

export const dynamic = 'force-dynamic'

/**
 * Setup Route Group Layout
 *
 * This layout wraps routes for authenticated users who haven't completed setup.
 * It implements a "reverse guard" that redirects completed users AWAY.
 *
 * Flow: (auth) → (setup) → (app)
 *       login → onboarding → review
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
    if (setupComplete) {
      redirect('/review') // Setup complete, go to main app
    }
  }

  // Minimal layout for setup flows (no TopBar, no navigation)
  return <>{children}</>
}
