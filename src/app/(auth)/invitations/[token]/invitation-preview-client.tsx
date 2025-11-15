'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/button'
import { Badge } from '@/components/ui/badge'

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

export function InvitationPreviewClient({ invitation, organization, token }: InvitationPreviewClientProps) {
  const router = useRouter()

  const formatExpiryDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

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
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">You've been invited!</h1>
        <p className="text-zinc-600">
          You've been invited to join <span className="font-semibold">{organization.name}</span>
        </p>
      </div>

      {/* Invitation Details Card */}
      <div className="rounded-lg border bg-card p-6 space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-600">Organization</span>
            <span className="font-semibold">{organization.name}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-600">Email</span>
            <span className="font-mono text-sm">{invitation.email}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-600">Role</span>
            <Badge variant={getRoleBadgeVariant(invitation.role)}>
              {invitation.role}
            </Badge>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-600">Expires</span>
            <span className="text-sm">{formatExpiryDate(invitation.expiresAt)}</span>
          </div>
        </div>
      </div>

      {/* Important Notice */}
      <div className="rounded-lg bg-blue-50 border border-blue-200 p-4">
        <p className="text-sm text-blue-900">
          <strong>Note:</strong> You'll need to sign in with <span className="font-mono">{invitation.email}</span> to accept this invitation.
        </p>
      </div>

      {/* Action Buttons */}
      <div className="space-y-3">
        <Button
          onClick={() => router.push('/login')}
          className="w-full"
          size="lg"
        >
          Sign In to Accept
        </Button>

        <p className="text-center text-sm text-zinc-600">
          Don't have an account?{' '}
          <button
            onClick={() => router.push('/login')}
            className="font-medium text-blue-600 hover:text-blue-700 underline"
          >
            Create one now
          </button>
        </p>
      </div>

      {/* Help Text */}
      <div className="text-center text-sm text-zinc-500 space-y-1">
        <p>After signing in, you'll be automatically added to the organization.</p>
        <p>This invitation link will be saved until you complete the process.</p>
      </div>
    </div>
  )
}
