import { redirect } from 'next/navigation'

import { auth } from '@/lib/auth/config'
import { setupService } from '@shared/services/setup.service'

import LoginWrapper from './login-wrapper'

export default async function LoginPage() {
  const needsOnboarding = await setupService.needsOnboarding()
  if (needsOnboarding) {
    redirect('/register')
  }

  const session = await auth()
  if (session?.user) {
    redirect('/review')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-100 p-4">
      <LoginWrapper />
    </div>
  )
}
