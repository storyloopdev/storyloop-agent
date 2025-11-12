import { redirect } from 'next/navigation'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { setupService } from '@shared/services/setup.service'
import { getUserRole } from '@/lib/db/queries/users'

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

      const isADOConfigured = await setupService.isADOConfigured()

      if (!isADOConfigured && role === 'ADMIN') {
        redirect('/settings')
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
