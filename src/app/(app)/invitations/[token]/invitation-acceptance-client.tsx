'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/card'
import { Button } from '@/components/button'
import { Alert, AlertDescription } from '@/components/alert'
import { Loader2, AlertCircle, CheckCircle, Building2, Mail, Shield } from 'lucide-react'
import { getInvitation, acceptInvitation } from '@/app/(app)/settings/invitations/actions'

interface InvitationAcceptanceClientProps {
  token: string
  userEmail: string
}

export function InvitationAcceptanceClient({ token, userEmail }: InvitationAcceptanceClientProps) {
  const [invitation, setInvitation] = useState<{
    email: string
    role: string
    expiresAt: string
    organization: {
      id: string
      name: string
      slug: string
    }
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  useEffect(() => {
    async function loadInvitation() {
      try {
        const result = await getInvitation({ token })
        if (result?.data) {
          setInvitation({
            email: result.data.invitation.email,
            role: result.data.invitation.role,
            expiresAt: result.data.invitation.expiresAt,
            organization: result.data.organization,
          })
        } else {
          setError('Invalid or expired invitation')
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load invitation')
      } finally {
        setLoading(false)
      }
    }

    loadInvitation()
  }, [token])

  const handleAccept = () => {
    startTransition(async () => {
      try {
        const result = await acceptInvitation({ token })
        if (result?.data) {
          setSuccess(true)
          setTimeout(() => {
            router.push('/review')
            router.refresh()
          }, 2000)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to accept invitation')
      }
    })
  }

  const handleDecline = () => {
    router.push('/review')
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    )
  }

  if (success) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CheckCircle className="h-6 w-6 text-green-600" />
            <CardTitle>Invitation accepted!</CardTitle>
          </div>
          <CardDescription>
            You have successfully joined {invitation?.organization.name}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Redirecting you to the application...
          </p>
        </CardContent>
      </Card>
    )
  }

  if (error || !invitation) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertCircle className="h-6 w-6 text-destructive" />
            <CardTitle>Invalid invitation</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertDescription>{error || 'This invitation is no longer valid'}</AlertDescription>
          </Alert>
        </CardContent>
        <CardFooter>
          <Button onClick={() => router.push('/review')}>Go to application</Button>
        </CardFooter>
      </Card>
    )
  }

  // Check if invitation email matches current user
  const emailMismatch = invitation.email.toLowerCase() !== userEmail.toLowerCase()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Organization invitation</CardTitle>
        <CardDescription>
          You have been invited to join an organization
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <Building2 className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div>
              <p className="text-sm font-medium">Organization</p>
              <p className="text-sm text-muted-foreground">{invitation.organization.name}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div>
              <p className="text-sm font-medium">Role</p>
              <p className="text-sm text-muted-foreground capitalize">
                {invitation.role.toLowerCase()}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div>
              <p className="text-sm font-medium">Invited email</p>
              <p className="text-sm text-muted-foreground">{invitation.email}</p>
            </div>
          </div>
        </div>

        {emailMismatch && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              This invitation was sent to {invitation.email}, but you are signed in as {userEmail}.
              Please sign in with the invited email address to accept this invitation.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
      <CardFooter className="flex gap-2">
        <Button
          onClick={handleDecline}
          variant="outline"
          disabled={isPending}
        >
          Decline
        </Button>
        <Button
          onClick={handleAccept}
          disabled={isPending || emailMismatch}
        >
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Accept invitation
        </Button>
      </CardFooter>
    </Card>
  )
}
