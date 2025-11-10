import { redirect } from 'next/navigation'

import { auth } from '@/lib/auth/config'
import { setupService } from '@shared/services/setup.service'

export default async function Home() {
  const needsOnboarding = await setupService.needsOnboarding()
  if (needsOnboarding) {
    redirect('/register')
  }

  // Check authentication
  const session = await auth()
  if (!session?.user) {
    redirect('/login')
  }

  const isADOConfigured = await setupService.isADOConfigured()
  if (!isADOConfigured && session.user.role === 'ADMIN') {
    redirect('/settings')
  }

  redirect('/review')
}
