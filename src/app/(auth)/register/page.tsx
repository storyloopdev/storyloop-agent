import { redirect } from 'next/navigation'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { setupService } from '@shared/services/setup.service'

import RegisterWrapper from './register-wrapper'

export default async function RegisterPage() {
  const needsOnboarding = await setupService.needsOnboarding()
  if (!needsOnboarding) {
    redirect('/login')
  }

  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    redirect('/review')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-100 p-4">
      <RegisterWrapper />
    </div>
  )
}
