import { redirect } from 'next/navigation'

import { setupService } from '@shared/services/setup.service'

export default async function SetupPage() {
  const needsOnboarding = await setupService.needsOnboarding()

  if (needsOnboarding) {
    redirect('/register')
  }

  redirect('/login')
}
