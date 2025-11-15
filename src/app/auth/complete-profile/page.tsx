import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { listUserOrganizations } from '@/lib/db/queries/organizations'
import { ProfileCompletionClient } from './profile-completion-client'

export default async function CompleteProfilePage() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Check if user has an organization
  const userOrgs = await listUserOrganizations(user.id)

  // Check if profile is already complete (has username, name, AND organization)
  const metadata = user.user_metadata
  if (metadata?.username && metadata?.name && userOrgs.length > 0) {
    redirect('/review')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 p-4 sm:p-6">
      <ProfileCompletionClient user={user} />
    </div>
  )
}

