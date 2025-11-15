'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { OAuthButtons } from '@/app/(auth)/login/oauth-buttons'
import { SecurityShield, TrustBadge, SecureFooter } from '@/components/invitation/trust-indicators'
import { formatRelativeTime, getExpiryMessage } from '@/lib/utils/date-formatting'
import { Mail, Clock } from 'lucide-react'

interface InvitationPreviewClientProps {
  invitation: {
    email: string
    role: string
    expiresAt: string
  }
  organization: {
    name: string
    slug: string
  }
  token: string
}

export function InvitationPreviewClient({ invitation, organization }: InvitationPreviewClientProps) {
  const router = useRouter()
  const expiryInfo = getExpiryMessage(invitation.expiresAt)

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

  return (
    <div className="max-w-md mx-auto space-y-6">
      {/* Header with trust signals */}
      <div className="text-center space-y-3">
        <SecurityShield />
        <h1 className="text-3xl font-bold">You've been invited!</h1>
        <p className="text-zinc-600 text-lg">
          Join <span className="font-semibold text-zinc-900">{organization.name}</span> as{' '}
          <Badge variant={getRoleBadgeVariant(invitation.role)} className="ml-1">
            {invitation.role}
          </Badge>
        </p>
      </div>

      {/* Trust Badge */}
      <div className="flex justify-center">
        <TrustBadge />
      </div>

      {/* Invitation Details - More compact */}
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
