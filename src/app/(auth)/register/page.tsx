import { redirect } from 'next/navigation'

import { auth } from '@/lib/auth/config'
import { setupService } from '@shared/services/setup.service'

import RegisterWrapper from './register-wrapper'

export default async function RegisterPage() {
  const needsOnboarding = await setupService.needsOnboarding()
  if (!needsOnboarding) {
    redirect('/login')
  }

  const session = await auth()
  if (session?.user) {
    redirect('/review')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-100 p-4">
      <RegisterWrapper />
    </div>
  )
}
