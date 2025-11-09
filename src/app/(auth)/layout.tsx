import { redirect } from 'next/navigation'

import { auth } from '@/lib/auth/config'
import { setupService } from '@shared/services/setup.service'

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const needsOnboarding = await setupService.needsOnboarding()

  if (!needsOnboarding) {
    const session = await auth()
    if (session?.user) {
      const isADOConfigured = await setupService.isADOConfigured()

      if (!isADOConfigured && session.user.role === 'ADMIN') {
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
