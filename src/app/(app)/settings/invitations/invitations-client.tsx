'use client'

import { useState, useTransition } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/card'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { Label } from '@/components/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/select'
import { Badge } from '@/components/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/dropdown-menu'
import { Loader2, Mail, X, Copy, Clock, MoreVertical } from 'lucide-react'
import { Notification, notify } from '@/components/shared/notification'
import {
  inviteUser,
  revokeInvitationAction
} from '@/app/(app)/organizations/actions'

interface Invitation {
  id: string
  email: string
  role: string
  status: string
  createdAt: string
  expiresAt: string
  token?: string
}

interface InvitationsClientProps {
  initialInvitations: Invitation[]
}

/**
 * Format relative time until expiry
 */
function formatExpiryTime(expiresAt: string): { text: string; variant: 'default' | 'secondary' | 'destructive' } {
  const now = new Date()
  const expiry = new Date(expiresAt)
  const diffMs = expiry.getTime() - now.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffMinutes = Math.floor(diffMs / (1000 * 60))

  if (diffMs < 0) {
    return { text: 'Expired', variant: 'destructive' }
  }

  if (diffDays > 1) {
    return { text: `Expires in ${diffDays} days`, variant: 'default' }
  }
  if (diffDays === 1) {
    return { text: 'Expires tomorrow', variant: 'secondary' }
  }
  if (diffHours > 1) {
    return { text: `Expires in ${diffHours} hours`, variant: 'secondary' }
  }
  if (diffMinutes > 0) {
    return { text: `Expires in ${diffMinutes} minutes`, variant: 'destructive' }
  }
  return { text: 'Expiring soon', variant: 'destructive' }
}

/**
 * Copy invitation link to clipboard
 */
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

/**
 * Email validation regex
 */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function InvitationsClient({ initialInvitations }: InvitationsClientProps) {
  const [invitations, setInvitations] = useState(initialInvitations)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'MEMBER' | 'ADMIN'>('MEMBER')
  const [isPending, startTransition] = useTransition()
  const [formError, setFormError] = useState<string | null>(null)

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    // Client-side validation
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

      if (result?.data) {
        if (result.data.invitation) {
          const newInvitation: Invitation = {
            id: result.data.invitation.id,
            email: result.data.invitation.email,
            role: result.data.invitation.role,
            status: result.data.invitation.status || 'PENDING',
            createdAt: result.data.invitation.createdAt || new Date().toISOString(),
            expiresAt: result.data.invitation.expiresAt,
            token: result.data.invitation.token,
          }

          // Add to beginning of list (most recent first)
          setInvitations(prev => [newInvitation, ...prev])
          setInviteEmail('')
          setFormError(null)

          // Show appropriate success message based on email status
          if (result.data.emailSent) {
            notify.success(`Invitation email sent to ${trimmedEmail}`, 'toast')
          } else if (result.data.emailError) {
            notify.warning(`Invitation created but email failed to send: ${result.data.emailError}. Copy the link below to share manually.`, 'toast')
          } else {
            notify.success(`Invitation created for ${trimmedEmail}. Copy the link below to share.`, 'toast')
          }
        }
      }
    })
  }

  const handleRevokeInvitation = async (invitationId: string, email: string) => {
    startTransition(async () => {
      const result = await revokeInvitationAction({ invitationId })

      if (result?.serverError) {
        notify.error('Failed to revoke invitation. Please try again.', 'toast')
        return
      }

      if (result?.data) {
        setInvitations(prev => prev.filter(inv => inv.id !== invitationId))
        notify.success(`Invitation for ${email} revoked`, 'toast')
      }
    })
  }

  const handleCopyLink = async (token: string, email: string) => {
    const success = await copyInvitationLink(token)
    if (success) {
      notify.success('Invitation link copied to clipboard', 'toast')
    } else {
      notify.error('Failed to copy link. Please try again.', 'toast')
    }
  }

  return (
    <section>
      <div className="w-full space-y-6">
        {/* Header */}
        <header className="space-y-1.5">
          <h1 className="text-xl font-semibold text-neutral-900">Invitations</h1>
          <p className="text-sm text-neutral-600">
            Invite team members to join this organization
          </p>
        </header>

        {/* Invitation Form */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold">Send invitation</CardTitle>
            <CardDescription className="text-sm text-neutral-600">
              Enter an email address and select a role to send an invitation
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleInvite} className="space-y-5" noValidate>
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-neutral-900">
                  Email address <span className="text-red-500" aria-label="required">*</span>
                </Label>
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
                  className="h-9"
                />
                <p className="text-xs text-neutral-500">
                  User will receive an invitation at this email address
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="role" className="text-sm font-medium text-neutral-900">
                  Role <span className="text-red-500" aria-label="required">*</span>
                </Label>
                <Select
                  value={inviteRole}
                  onValueChange={(value) => setInviteRole(value as 'MEMBER' | 'ADMIN')}
                  disabled={isPending}
                >
                  <SelectTrigger id="role" className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MEMBER">Member</SelectItem>
                    <SelectItem value="ADMIN">Admin</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-neutral-500">
                  Select the role for this team member
                </p>
              </div>
              {formError && (
                <Notification
                  type="error"
                  message={formError}
                  mode="inline"
                  id="form-error"
                />
              )}
              <div className="pt-2">
                <Button type="submit" disabled={isPending} className="w-full h-9">
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  <Mail className="mr-2 h-4 w-4" />
                  Send invitation
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Pending Invitations Table */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold">Pending invitations</CardTitle>
            <CardDescription className="text-sm text-neutral-600">
              {invitations.length === 0
                ? 'No pending invitations'
                : `${invitations.length} pending invitation${invitations.length === 1 ? '' : 's'}`}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {invitations.length === 0 ? (
              <div className="text-center py-12 px-4">
                <Mail className="mx-auto h-12 w-12 text-neutral-400 mb-4" />
                <p className="text-sm font-medium text-neutral-900 mb-1">No pending invitations</p>
                <p className="text-sm text-neutral-500">
                  Invitations you send will appear here
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-neutral-200">
                      <TableHead className="h-11 font-semibold text-neutral-700">Email</TableHead>
                      <TableHead className="h-11 font-semibold text-neutral-700">Role</TableHead>
                      <TableHead className="h-11 font-semibold text-neutral-700">Status</TableHead>
                      <TableHead className="h-11 font-semibold text-neutral-700">Expires</TableHead>
                      <TableHead className="h-11 font-semibold text-neutral-700 w-[100px] text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invitations.map((invitation) => {
                      const expiryInfo = formatExpiryTime(invitation.expiresAt)
                      const isExpired = new Date(invitation.expiresAt) < new Date()
                      
                      return (
                        <TableRow key={invitation.id} className="border-b border-neutral-100 hover:bg-neutral-50/50 transition-colors">
                          <TableCell className="py-3 font-medium text-neutral-900">{invitation.email}</TableCell>
                          <TableCell className="py-3">
                            <Badge variant="outline" className="capitalize font-normal">
                              {invitation.role.toLowerCase()}
                            </Badge>
                          </TableCell>
                          <TableCell className="py-3">
                            <Badge 
                              variant={isExpired ? 'solid' : 'default'}
                              className="capitalize font-normal"
                            >
                              {isExpired ? 'Expired' : invitation.status.toLowerCase()}
                            </Badge>
                          </TableCell>
                          <TableCell className="py-3">
                            <div className="flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5 text-neutral-400" />
                              <span className={`text-sm font-medium ${
                                expiryInfo.variant === 'destructive' 
                                  ? 'text-red-600' 
                                  : expiryInfo.variant === 'secondary'
                                  ? 'text-amber-600'
                                  : 'text-neutral-600'
                              }`}>
                                {expiryInfo.text}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="py-3 text-right">
                            <DropdownMenu modal={false}>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={isPending}
                                  className="h-8 w-8 p-0 hover:bg-neutral-100"
                                  aria-label={`Actions for ${invitation.email}`}
                                >
                                  <MoreVertical className="h-4 w-4 text-neutral-600" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent 
                                align="end" 
                                className="min-w-[180px]"
                                sideOffset={4}
                              >
                                {invitation.token && (
                                  <>
                                    <DropdownMenuItem
                                      onClick={() => handleCopyLink(invitation.token!, invitation.email)}
                                      disabled={isPending}
                                      className="cursor-pointer"
                                    >
                                      <Copy className="h-4 w-4 mr-2" />
                                      Copy invitation link
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                  </>
                                )}
                                <DropdownMenuItem
                                  variant="destructive"
                                  onClick={() => handleRevokeInvitation(invitation.id, invitation.email)}
                                  disabled={isPending}
                                  className="cursor-pointer"
                                >
                                  <X className="h-4 w-4 mr-2" />
                                  Revoke invitation
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
