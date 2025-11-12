import { redirect } from 'next/navigation'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { setupService } from '@shared/services/setup.service'
import { getUserRole } from '@/lib/db/queries/users'
import { getCurrentOrganizationId } from '@/lib/organization/context'

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const needsOnboarding = await setupService.needsOnboarding()

  if (!needsOnboarding) {
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (user) {
      const role = getUserRole(user)

      // Get organization context
      const organizationId = await getCurrentOrganizationId()
      if (organizationId) {
        const isADOConfigured = await setupService.isADOConfigured(organizationId)

        if (!isADOConfigured && role === 'ADMIN') {
          redirect('/settings')
        }
      }

      redirect('/review')
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-100">
      {children}
    </div>
  )
}
