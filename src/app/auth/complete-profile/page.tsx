import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { listUserWorkspaces } from '@/lib/db/queries/workspaces'
import { CenteredLayout } from '@/components/layout'
import { ProfileCompletion } from './profile-completion'

export default async function CompleteProfilePage() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Check if user has a workspace
  const userWorkspaces = await listUserWorkspaces(user.id)
  const hasWorkspace = userWorkspaces.length > 0

  // Check if profile is already complete (has username, name, AND workspace)
  const metadata = user.user_metadata
  if (metadata?.username && metadata?.name && hasWorkspace) {
    redirect('/review')
  }

  return (
    <CenteredLayout background="muted">
      <ProfileCompletion user={user} hasWorkspace={hasWorkspace} />
    </CenteredLayout>
  )
}

