import { redirect } from 'next/navigation'

import { setupService } from '@shared/services/setup.service'

export default async function SetupLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // If setup is already complete, redirect to login
  const needsOnboarding = await setupService.needsOnboarding()
  if (!needsOnboarding) {
    redirect('/login')
  }

  return (
    <div className="min-h-screen bg-zinc-100">
      {children}
    </div>
  )
}
