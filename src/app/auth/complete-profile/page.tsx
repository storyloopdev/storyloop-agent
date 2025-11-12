import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { ProfileCompletionClient } from './profile-completion-client'

export default async function CompleteProfilePage() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Check if profile is already complete (has username and name)
  const metadata = user.user_metadata
  if (metadata?.username && metadata?.name) {
    redirect('/review')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-100 p-4">
      <ProfileCompletionClient user={user} />
    </div>
  )
}
