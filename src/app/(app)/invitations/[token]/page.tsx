import { createServerSupabaseClient } from '@/lib/supabase/server'
import { setPendingInvitation } from '@/lib/invitation/context'
import { InvitationAcceptanceClient } from './invitation-acceptance-client'

interface InvitationPageProps {
  params: Promise<{
    token: string
  }>
}

export default async function InvitationPage(props: InvitationPageProps) {
  const params = await props.params

  // Optionally check auth state (works for both authenticated and unauthenticated users)
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Store invitation token in cookie to preserve context through auth flow
  await setPendingInvitation(params.token)

  return (
    <div className="container max-w-2xl mx-auto py-12">
      <InvitationAcceptanceClient
        token={params.token}
        user={user}  // null if not authenticated
      />
    </div>
  )
}
