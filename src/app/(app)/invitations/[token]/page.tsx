import { requireAuth } from '@/lib/auth/guards'
import { InvitationAcceptanceClient } from './invitation-acceptance-client'

interface InvitationPageProps {
  params: Promise<{
    token: string
  }>
}

export default async function InvitationPage(props: InvitationPageProps) {
  const params = await props.params
  const session = await requireAuth()

  return (
    <div className="container max-w-2xl mx-auto py-12">
      <InvitationAcceptanceClient token={params.token} userEmail={session.user.email || ''} />
    </div>
  )
}
