import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { countUsers } from '@/lib/db/queries/users'

import { LoginClient } from './login-client'

export default async function LoginPage() {
  // Check if this is first-time setup
  const userCount = await countUsers()
  if (userCount === 0) {
    redirect('/register')
  }

  // Check if already logged in
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    redirect('/review')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-100 p-4">
      <LoginClient />
    </div>
  )
}
