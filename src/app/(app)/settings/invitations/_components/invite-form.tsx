'use client'

/**
 * InviteForm - Client Component
 *
 * Must be client: uses useActionState for form state management
 * and clipboard API access for copying invitation links.
 *
 * Uses Next.js recommended pattern: useActionState + form action
 */

import { useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { SettingsCard } from '@/components/settings-card'
import { SettingsRow } from '@/components/settings-row'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/select'
import { Loader2, Mail, X, Copy, Link2 } from 'lucide-react'
import { Notification, notify } from '@/components/notification'
import { inviteUser, type InviteUserState } from '@/app/(app)/workspaces/actions'

async function copyInvitationLink(token: string): Promise<boolean> {
  const inviteLink = `${window.location.origin}/invitations/${token}`
  try {
    await navigator.clipboard.writeText(inviteLink)
    return true
  } catch (err) {
    console.error('Failed to copy link:', err)
    return false
  }
}

const initialState: InviteUserState = {
  success: false,
  message: undefined,
  invitation: undefined,
  emailSent: undefined,
  emailError: undefined,
}

export function InviteForm() {
  const router = useRouter()
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'MEMBER' | 'ADMIN'>('MEMBER')
  const [justCreatedToken, setJustCreatedToken] = useState<string | null>(null)

  // useActionState for form submission with progressive enhancement
  const [state, formAction, isPending] = useActionState(inviteUser, initialState)

  // Handle success: show notifications, reset form, refresh page
  useEffect(() => {
    if (state.success && state.invitation) {
      // Reset email input
      setInviteEmail('')

      // Store token for copy link display
      if (state.invitation.token) {
        setJustCreatedToken(state.invitation.token)
      }

      // Show appropriate notification
      if (state.emailSent) {
        notify.success(`Invitation sent to ${state.invitation.email}`, 'toast')
      } else if (state.emailError) {
        notify.warning('Invitation created but email failed to send. Copy the link below to share manually.', 'toast')
      } else {
        notify.success(`Invitation created. Copy the link below to share with ${state.invitation.email}.`, 'toast')
      }

      // Refresh to update the pending invitations list
      router.refresh()
    }
  }, [state.success, state.invitation, state.emailSent, state.emailError, router])

  const handleCopyLink = async (token: string) => {
    const success = await copyInvitationLink(token)
    if (success) {
      notify.success('Invitation link copied to clipboard', 'toast')
    } else {
      notify.error('Failed to copy link. Please try again.', 'toast')
    }
  }

  return (
    <form action={formAction} noValidate>
      <SettingsCard>
        <SettingsRow
          label="Email address"
          description="User will receive an invitation at this email address"
        >
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="colleague@example.com"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            disabled={isPending}
            autoComplete="email"
            required
            aria-required="true"
            aria-invalid={!!state.message && !state.success}
            className="w-full"
          />
        </SettingsRow>
        <SettingsRow
          label="Role"
          description="Select the permissions for this team member"
        >
          {/* Hidden input for form submission since Select doesn't support name */}
          <input type="hidden" name="role" value={inviteRole} />
          <Select
            value={inviteRole}
            onValueChange={(value) => setInviteRole(value as 'MEMBER' | 'ADMIN')}
            disabled={isPending}
          >
            <SelectTrigger id="role">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MEMBER">Member</SelectItem>
              <SelectItem value="ADMIN">Admin</SelectItem>
            </SelectContent>
          </Select>
        </SettingsRow>
        {state.message && !state.success && (
          <SettingsRow label="" fullWidth>
            <Notification
              type="error"
              message={state.message}
              mode="inline"
              id="form-error"
            />
          </SettingsRow>
        )}
        <SettingsRow label="" fullWidth className="justify-end">
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <Mail className="mr-2 h-4 w-4" />
            Create invitation
          </Button>
        </SettingsRow>

        {justCreatedToken && (
          <SettingsRow label="" fullWidth>
            <div className="w-full p-3 bg-blue-50 border border-blue-200 rounded-md">
              <div className="flex items-start gap-3">
                <Link2 className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-blue-900 mb-1">
                    Invitation link ready
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="text-xs bg-white px-2 py-1 rounded border border-blue-200 text-blue-800 truncate flex-1">
                      {typeof window !== 'undefined' ? window.location.origin : ''}/invitations/{justCreatedToken}
                    </code>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleCopyLink(justCreatedToken)}
                      className="flex-shrink-0 h-7 text-xs"
                    >
                      <Copy className="h-3 w-3 mr-1" />
                      Copy
                    </Button>
                  </div>
                  <p className="text-xs text-blue-700 mt-2">
                    Share this link with the invitee. It expires in 7 days.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setJustCreatedToken(null)}
                  className="flex-shrink-0 h-6 w-6 p-0 text-blue-600 hover:text-blue-800"
                  aria-label="Dismiss invitation link"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </SettingsRow>
        )}
      </SettingsCard>
    </form>
  )
}
