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
import { Loader2, Mail, X, Copy, Clock } from 'lucide-react'
import { toast } from 'sonner'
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

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()

    // Client-side validation
    const trimmedEmail = inviteEmail.trim()
    if (!trimmedEmail) {
      toast.error('Email is required')
      return
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      toast.error('Please enter a valid email address')
      return
    }

    startTransition(async () => {
      const result = await inviteUser({ email: trimmedEmail, role: inviteRole })

      if (!result) {
        toast.error('Failed to send invitation. Please try again.')
        return
      }

      if (result.serverError) {
        toast.error(result.serverError)
        return
      }

      if (result.validationErrors) {
        const errors = Object.values(result.validationErrors).flat()
        toast.error(errors.join(', ') || 'Invalid input. Please check your email address.')
        return
      }

      if (result.data?.invitation) {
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

        // Show appropriate success message based on email status
        if (result.data.emailSent) {
          toast.success(`Invitation email sent to ${trimmedEmail}`)
        } else if (result.data.emailError) {
          toast.warning(`Invitation created but email failed to send: ${result.data.emailError}. Copy the link below to share manually.`)
        } else {
          toast.success(`Invitation created for ${trimmedEmail}. Copy the link below to share.`)
        }
      } else {
        toast.error('Failed to send invitation. Please try again.')
      }
    })
  }

  const handleRevokeInvitation = async (invitationId: string, email: string) => {
    startTransition(async () => {
      const result = await revokeInvitationAction({ invitationId })

      if (!result) {
        toast.error('Failed to revoke invitation. Please try again.')
        return
      }

      if (result.serverError) {
        toast.error(result.serverError)
        return
      }

      if (result.validationErrors) {
        const errors = Object.values(result.validationErrors).flat()
        toast.error(errors.join(', ') || 'Failed to revoke invitation. Please try again.')
        return
      }

      if (result.data) {
        setInvitations(prev => prev.filter(inv => inv.id !== invitationId))
        toast.success(`Invitation for ${email} revoked`)
      } else {
        toast.error('Failed to revoke invitation. Please try again.')
      }
    })
  }

  const handleCopyLink = async (token: string, email: string) => {
    const success = await copyInvitationLink(token)
    if (success) {
      toast.success('Invitation link copied to clipboard')
    } else {
      toast.error('Failed to copy link. Please try again.')
    }
  }

  return (
    <section>
      <div className="w-full space-y-8">
        {/* Header */}
        <header className="space-y-1">
          <h1 className="text-xl font-semibold text-neutral-900">Invitations</h1>
          <p className="text-sm text-neutral-500">
            Invite team members to join this organization
          </p>
        </header>

        {/* Invitation Form - Inline Design */}
        <Card>
          <CardHeader>
            <CardTitle>Send invitation</CardTitle>
            <CardDescription>
              Enter an email address and select a role to send an invitation
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleInvite} className="space-y-4" noValidate>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1 space-y-2">
                  <Label htmlFor="email" className="sr-only">
                    Email address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="colleague@example.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    disabled={isPending}
                    autoComplete="email"
                    required
                    aria-required="true"
                    className="w-full"
                  />
                </div>
                <div className="w-full sm:w-[180px] space-y-2">
                  <Label htmlFor="role" className="sr-only">
                    Role
                  </Label>
                  <Select
                    value={inviteRole}
                    onValueChange={(value) => setInviteRole(value as 'MEMBER' | 'ADMIN')}
                    disabled={isPending}
                  >
                    <SelectTrigger id="role" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MEMBER">Member</SelectItem>
                      <SelectItem value="ADMIN">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
                    {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    <Mail className="mr-2 h-4 w-4" />
                    Send invitation
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Pending Invitations Table */}
        <Card>
          <CardHeader>
            <CardTitle>Pending invitations</CardTitle>
            <CardDescription>
              {invitations.length === 0
                ? 'No pending invitations'
                : `${invitations.length} pending invitation${invitations.length === 1 ? '' : 's'}`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {invitations.length === 0 ? (
              <div className="text-center py-12">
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
                    <TableRow>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead className="w-[120px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invitations.map((invitation) => {
                      const expiryInfo = formatExpiryTime(invitation.expiresAt)
                      const isExpired = new Date(invitation.expiresAt) < new Date()
                      
                      return (
                        <TableRow key={invitation.id}>
                          <TableCell className="font-medium">{invitation.email}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize">
                              {invitation.role.toLowerCase()}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant={isExpired ? 'destructive' : 'default'}
                              className="capitalize"
                            >
                              {isExpired ? 'Expired' : invitation.status.toLowerCase()}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Clock className="h-3 w-3 text-neutral-400" />
                              <span className={`text-sm ${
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
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {invitation.token && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleCopyLink(invitation.token!, invitation.email)}
                                  disabled={isPending}
                                  aria-label={`Copy invitation link for ${invitation.email}`}
                                  className="h-8 w-8 p-0"
                                >
                                  <Copy className="h-4 w-4" />
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRevokeInvitation(invitation.id, invitation.email)}
                                disabled={isPending}
                                aria-label={`Revoke invitation for ${invitation.email}`}
                                className="h-8 w-8 p-0"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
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
