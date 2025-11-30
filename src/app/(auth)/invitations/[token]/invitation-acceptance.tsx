'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/card'
import { Button } from '@/components/button'
import { Alert, AlertDescription } from '@/components/alert'
import { Loader2, AlertCircle, Building2, Mail, Shield, Clock } from 'lucide-react'
import { getInvitation, acceptInvitation } from '@/app/(app)/workspaces/actions'
import { SuccessAnimation } from './_components/success-animation'
import { OAuthButtons } from '@/app/(auth)/login/oauth-buttons'
import { Badge } from '@/components/badge'
import { MetadataList } from '@/components/metadata-list'
import { Heading } from '@/components/typography'
import { Text } from '@/components/typography'
import { formatRelativeTime, getExpiryMessage } from '@/lib/utils/date-formatting'
import { INVITATION_REDIRECT_DELAY_MS } from '@/lib/constants'
import { createBrowserClient } from '@supabase/ssr'
import type { User } from '@supabase/supabase-js'
import { InvitationStatus } from '@/lib/types/invitation'

interface InvitationAcceptanceProps {
  token: string
  user: User | null  // null if not authenticated
}

export function InvitationAcceptance({ token, user }: InvitationAcceptanceProps) {
  const [invitation, setInvitation] = useState<{
    email: string
    role: string
    expiresAt: string
    status: string
    workspace: {
      id: string
      name: string
      slug: string
    }
    currentUser?: {
      isAlreadyMember: boolean
      currentRole: string | null
    }
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  // Determine auth state
  const isAuthenticated = !!user
  const userEmail = user?.email || ''

  // Store invitation token in cookie on mount (for OAuth flow persistence)
  useEffect(() => {
    async function storeToken() {
      const { storeInvitationToken } = await import('./actions')
      await storeInvitationToken(token)
    }
    storeToken()
  }, [token])

  useEffect(() => {
    async function loadInvitation() {
      try {
        const result = await getInvitation({ token })

        // Check for server action error
        if (result?.serverError) {
          setError(result.serverError)
          setLoading(false)
          return
        }

        if (result?.data) {
          const inv = result.data.invitation
          setInvitation({
            email: inv.email,
            role: inv.role,
            expiresAt: inv.expiresAt,
            status: inv.status,
            workspace: result.data.workspace,
            currentUser: result.data.currentUser,
          })

          // Set specific error messages for non-pending invitations
          if (inv.status === InvitationStatus.ACCEPTED) {
            setError('This invitation has already been accepted')
          } else if (inv.status === InvitationStatus.EXPIRED) {
            setError('This invitation has expired')
          } else if (inv.status === 'CANCELLED') {
            setError('This invitation has been cancelled')
          }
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
          }, INVITATION_REDIRECT_DELAY_MS)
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

  if (success && invitation) {
    return (
      <SuccessAnimation
        workspaceName={invitation.workspace.name}
        role={invitation.role}
      />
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
  const emailMismatch = isAuthenticated && invitation.email.toLowerCase() !== userEmail.toLowerCase()
  const isAlreadyMember = invitation.currentUser?.isAlreadyMember || false
  const currentRole = invitation.currentUser?.currentRole || null

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'default' as const
      case 'OWNER':
        return 'default' as const
      default:
        return 'secondary' as const
    }
  }

  // UNAUTHENTICATED STATE: Show public preview with OAuth buttons
  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-3">
          <Heading level="page">You have been invited!</Heading>
          <Text variant="secondary" className="text-lg">
            Join <span className="font-semibold text-foreground">{invitation.workspace.name}</span> workspace as{' '}
            <Badge variant={getRoleBadgeVariant(invitation.role)} className="ml-1">
              {invitation.role}
            </Badge>
          </Text>
        </div>

        {/* Invitation Details */}
        <Card>
          <CardContent className="pt-6">
            <MetadataList
              items={[
                {
                  icon: Mail,
                  value: (
                    <span className="font-mono text-sm bg-muted px-2 py-1 rounded">
                      {invitation.email}
                    </span>
                  ),
                },
                {
                  icon: Clock,
                  value: `Expires ${formatRelativeTime(invitation.expiresAt)}`,
                },
              ]}
            />
          </CardContent>
        </Card>

        {/* OAuth Buttons - PRIMARY ACTION */}
        <div className="space-y-3">
          <OAuthButtons variant="invitation" />
        </div>

        {/* Help Text */}
        <div className="text-center space-y-1">
          <Text variant="muted">After signing in, you will be automatically added to the workspace.</Text>
          <Text variant="help">This invitation is valid only for {invitation.email}</Text>
        </div>
      </div>
    )
  }

  // AUTHENTICATED STATE: Show accept/decline or email mismatch error
  return (
    <div className="max-w-md mx-auto space-y-6">
      {/* Header */}
      <div className="text-center space-y-3">
        <Heading level="page">Join {invitation.workspace.name} workspace</Heading>
        <Text variant="secondary" className="text-lg">
          You have been invited as{' '}
          <Badge variant={getRoleBadgeVariant(invitation.role)} className="ml-1">
            {invitation.role}
          </Badge>
        </Text>
      </div>

      {/* Invitation Details */}
      <Card>
        <CardContent className="pt-6">
          <MetadataList
            items={[
              {
                icon: Mail,
                value: (
                  <span className="font-mono text-sm bg-muted px-2 py-1 rounded">
                    {invitation.email}
                  </span>
                ),
              },
              {
                icon: Clock,
                value: `Expires ${formatRelativeTime(invitation.expiresAt)}`,
              },
            ]}
          />
        </CardContent>
      </Card>

      {/* Email Mismatch Error */}
      {emailMismatch && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="space-y-3">
            <div>
              <p className="font-medium mb-2">Email address mismatch</p>
              <p className="text-sm">
                This invitation was sent to{' '}
                <code className="font-mono bg-destructive/10 px-1 rounded">{invitation.email}</code>, but
                you are signed in as{' '}
                <code className="font-mono bg-destructive/10 px-1 rounded">{userEmail}</code>.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                const supabase = createBrowserClient(
                  process.env.NEXT_PUBLIC_SUPABASE_URL!,
                  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
                )
                await supabase.auth.signOut()
                router.refresh()
              }}
            >
              Sign Out & Continue
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Already Member Info */}
      {isAlreadyMember && !emailMismatch && (
        <Alert className="border-blue-200 bg-blue-50">
          <AlertCircle className="h-4 w-4 text-blue-600" />
          <AlertDescription>
            <p className="font-medium text-blue-900">You are already a member!</p>
            <p className="text-sm text-blue-700 mt-1">
              You are currently a <Badge variant="outline" className="mx-1">{currentRole}</Badge> in the {invitation.workspace.name} workspace.
            </p>
          </AlertDescription>
        </Alert>
      )}

      {/* Action Buttons */}
      {isAlreadyMember ? (
        <Button onClick={() => router.push('/review')} className="w-full">
          Go to Application
        </Button>
      ) : (
        <div className="flex gap-3">
          <Button onClick={handleDecline} variant="outline" disabled={isPending} className="flex-1">
            Decline
          </Button>
          <Button
            onClick={handleAccept}
            disabled={isPending || emailMismatch}
            className="flex-1"
          >
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Accept invitation
          </Button>
        </div>
      )}
    </div>
  )
}
