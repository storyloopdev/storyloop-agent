import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth/guards'
import { InvitationAcceptanceClient } from './invitation-acceptance-client'

interface InvitationPageProps {
  params: {
    token: string
  }
}

export default async function InvitationPage({ params }: InvitationPageProps) {
  const session = await requireAuth()

  return (
    <div className="container max-w-2xl mx-auto py-12">
      <InvitationAcceptanceClient token={params.token} userEmail={session.user.email} />
    </div>
  )
}
