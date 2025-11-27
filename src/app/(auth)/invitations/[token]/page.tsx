import { createServerSupabaseClient } from '@/lib/supabase/server'
import { PageShell } from '@/components/layout'
import { InvitationAcceptance } from './invitation-acceptance'

interface InvitationPageProps {
  params: Promise<{
    token: string
  }>
}

export default async function InvitationPage(props: InvitationPageProps) {
  const params = await props.params

  // Check auth state (works for both authenticated and unauthenticated users)
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <PageShell maxWidth="narrow" padding="y">
      <InvitationAcceptance
        token={params.token}
        user={user}  // null if not authenticated
      />
    </PageShell>
  )
}
