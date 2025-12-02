'use client'

/**
 * InviteForm - Client Component
 *
 * Must be client: controlled form inputs, useTransition for pending state,
 * clipboard API access for copying invitation links.
 */

import { useState, useTransition } from 'react'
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
import { inviteUser } from '@/app/(app)/workspaces/actions'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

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

export function InviteForm() {
  const router = useRouter()
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'MEMBER' | 'ADMIN'>('MEMBER')
  const [isPending, startTransition] = useTransition()
  const [formError, setFormError] = useState<string | null>(null)
  const [justCreatedToken, setJustCreatedToken] = useState<string | null>(null)

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setJustCreatedToken(null)

    const trimmedEmail = inviteEmail.trim()
    if (!trimmedEmail) {
      setFormError('Email is required')
      return
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setFormError('Please enter a valid email address')
      return
    }

    startTransition(async () => {
      const result = await inviteUser({ email: trimmedEmail, role: inviteRole })

      if (result?.serverError) {
        setFormError(result.serverError)
        notify.error('Failed to send invitation. Please try again.', 'toast')
        return
      }

      if (result?.validationErrors) {
        const errorMessages = Object.values(result.validationErrors).flat().join(', ')
        setFormError(errorMessages)
        return
      }

      if (result?.data?.invitation) {
        setInviteEmail('')
        setFormError(null)

        if (result.data.invitation.token) {
          setJustCreatedToken(result.data.invitation.token)
        }

        if (result.data.emailSent) {
          notify.success(`Invitation sent to ${trimmedEmail}`, 'toast')
        } else if (result.data.emailError) {
          notify.warning('Invitation created but email failed to send. Copy the link below to share manually.', 'toast')
        } else {
          notify.success(`Invitation created. Copy the link below to share with ${trimmedEmail}.`, 'toast')
        }

        // Refresh to update the pending invitations list
        router.refresh()
      }
    })
  }

  const handleCopyLink = async (token: string) => {
    const success = await copyInvitationLink(token)
    if (success) {
      notify.success('Invitation link copied to clipboard', 'toast')
    } else {
      notify.error('Failed to copy link. Please try again.', 'toast')
    }
  }

  return (
    <form onSubmit={handleInvite} noValidate>
      <SettingsCard>
        <SettingsRow
          label="Email address"
          description="User will receive an invitation at this email address"
        >
          <Input
            id="email"
            type="email"
            placeholder="colleague@example.com"
            value={inviteEmail}
            onChange={(e) => {
              setInviteEmail(e.target.value)
              setFormError(null)
            }}
            disabled={isPending}
            autoComplete="email"
            required
            aria-required="true"
            aria-invalid={!!formError}
            className="w-full"
          />
        </SettingsRow>
        <SettingsRow
          label="Role"
          description="Select the permissions for this team member"
        >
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
        {formError && (
          <SettingsRow label="" fullWidth>
            <Notification
              type="error"
              message={formError}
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
