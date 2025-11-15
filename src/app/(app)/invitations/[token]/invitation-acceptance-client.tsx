'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/card'
import { Button } from '@/components/button'
import { Alert, AlertDescription } from '@/components/alert'
import { Loader2, AlertCircle, Building2, Mail, Shield, Clock } from 'lucide-react'
import { getInvitation, acceptInvitation } from '@/app/(app)/organizations/actions'
import { SuccessAnimation } from '@/components/invitation/success-animation'
import { SecurityShield, TrustBadge, SecureFooter } from '@/components/invitation/trust-indicators'
import { OAuthButtons } from '@/app/(auth)/login/oauth-buttons'
import { Badge } from '@/components/ui/badge'
import { formatRelativeTime, getExpiryMessage } from '@/lib/utils/date-formatting'
import { createBrowserClient } from '@supabase/ssr'
import type { User } from '@supabase/supabase-js'

interface InvitationAcceptanceClientProps {
  token: string
  user: User | null  // null if not authenticated
}

export function InvitationAcceptanceClient({ token, user }: InvitationAcceptanceClientProps) {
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

  // Determine auth state
  const isAuthenticated = !!user
  const userEmail = user?.email || ''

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

  if (success && invitation) {
    return (
      <SuccessAnimation
        organizationName={invitation.organization.name}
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
    const expiryInfo = getExpiryMessage(invitation.expiresAt)

    return (
      <div className="max-w-md mx-auto space-y-6">
        {/* Header with trust signals */}
        <div className="text-center space-y-3">
          <SecurityShield />
          <h1 className="text-3xl font-bold">You've been invited!</h1>
          <p className="text-zinc-600 text-lg">
            Join <span className="font-semibold text-zinc-900">{invitation.organization.name}</span> as{' '}
            <Badge variant={getRoleBadgeVariant(invitation.role)} className="ml-1">
              {invitation.role}
            </Badge>
          </p>
        </div>

        {/* Trust Badge */}
        <div className="flex justify-center">
          <TrustBadge />
        </div>

        {/* Invitation Details */}
        <Card>
          <CardContent className="pt-6 space-y-3">
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-zinc-500" />
              <span className="font-mono text-sm bg-zinc-100 px-2 py-1 rounded">
                {invitation.email}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="h-4 w-4 text-zinc-500" />
              <div className="flex items-center gap-2">
                <span className="text-sm text-zinc-600">
                  Expires {formatRelativeTime(invitation.expiresAt)}
                </span>
                <Badge variant={expiryInfo.variant} className="text-xs">
                  {expiryInfo.text}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* OAuth Buttons - PRIMARY ACTION */}
        <div className="space-y-3">
          <OAuthButtons variant="invitation" />

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-zinc-500">Or</span>
            </div>
          </div>

          <Button
            variant="outline"
            onClick={() => router.push('/login')}
            className="w-full"
          >
            Continue with Email
          </Button>
        </div>

        {/* Trust Signals Footer */}
        <SecureFooter />

        {/* Help Text */}
        <div className="text-center text-sm text-zinc-500 space-y-1">
          <p>After signing in, you'll be automatically added to the organization.</p>
          <p className="text-xs">This invitation is valid only for {invitation.email}</p>
        </div>
      </div>
    )
  }

  // AUTHENTICATED STATE: Show accept/decline or email mismatch error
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
            <AlertDescription className="space-y-3">
              <div>
                <p className="font-medium mb-2">Email address mismatch</p>
                <p className="text-sm">
                  This invitation was sent to{' '}
                  <code className="font-mono bg-red-100 px-1 rounded">{invitation.email}</code>, but
                  you're signed in as{' '}
                  <code className="font-mono bg-red-100 px-1 rounded">{userEmail}</code>.
                </p>
              </div>
              <div>
                <p className="text-sm font-medium mb-2">To accept this invitation:</p>
                <ol className="text-sm list-decimal list-inside space-y-1 ml-2">
                  <li>Sign out of your current account</li>
                  <li>Sign in with {invitation.email}</li>
                  <li>Return to this invitation link</li>
                </ol>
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
                  router.push('/login')
                }}
                className="mt-2"
              >
                Sign Out & Try Again
              </Button>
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
