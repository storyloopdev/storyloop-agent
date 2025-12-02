'use client'

/**
 * InvitationActions - Client Component
 *
 * Must be client: onClick handlers for copy/resend/revoke,
 * useTransition for pending state, clipboard API access.
 */

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/dropdown-menu'
import { Mail, Copy, Trash2, MoreVertical } from 'lucide-react'
import { notify } from '@/components/notification'
import { revokeInvitationAction, resendInvitation } from '@/app/(app)/workspaces/actions'

interface InvitationActionsProps {
  invitationId: string
  email: string
  token?: string
  isExpired: boolean
}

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

export function InvitationActions({ invitationId, email, token, isExpired }: InvitationActionsProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const handleResend = () => {
    startTransition(async () => {
      const result = await resendInvitation({ invitationId })

      if (result?.serverError) {
        notify.error(result.serverError, 'toast')
        return
      }

      if (result?.data) {
        if (result.data.emailSent) {
          notify.success(`Invitation resent to ${email}`, 'toast')
        } else {
          notify.warning(`Failed to send email to ${email}. ${result.data.emailError || 'Please try again.'}`, 'toast')
        }
      }
    })
  }

  const handleCopyLink = async () => {
    if (!token) return
    const success = await copyInvitationLink(token)
    if (success) {
      notify.success('Invitation link copied to clipboard', 'toast')
    } else {
      notify.error('Failed to copy link. Please try again.', 'toast')
    }
  }

  const handleRevoke = () => {
    startTransition(async () => {
      const result = await revokeInvitationAction({ invitationId })

      if (result?.serverError) {
        notify.error('Failed to revoke invitation. Please try again.', 'toast')
        return
      }

      if (result?.data) {
        notify.success(`Invitation for ${email} revoked`, 'toast')
        router.refresh()
      }
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          disabled={isPending}
          className="h-8 w-8 p-0"
        >
          <MoreVertical className="h-4 w-4" />
          <span className="sr-only">Open menu</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {token && !isExpired && (
          <>
            <DropdownMenuItem onClick={handleResend} disabled={isPending}>
              <Mail className="mr-2 h-4 w-4" />
              Resend email
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleCopyLink} disabled={isPending}>
              <Copy className="mr-2 h-4 w-4" />
              Copy link
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem
          onClick={handleRevoke}
          disabled={isPending}
          className="text-red-600 focus:text-red-600 focus:bg-red-50"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Revoke invitation
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
