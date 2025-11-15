'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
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
import { Alert, AlertDescription } from '@/components/alert'
import { AlertCircle, Loader2, Mail, X } from 'lucide-react'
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
}

interface InvitationsClientProps {
  initialInvitations: Invitation[]
}

export function InvitationsClient({ initialInvitations }: InvitationsClientProps) {
  const [invitations, setInvitations] = useState(initialInvitations)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'MEMBER' | 'ADMIN'>('MEMBER')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    // Client-side validation
    if (!inviteEmail.trim()) {
      setError('Email is required')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail)) {
      setError('Please enter a valid email address')
      return
    }

    startTransition(async () => {
      const result = await inviteUser({ email: inviteEmail, role: inviteRole })

      // Check for server errors (from safe action)
      if (result?.serverError) {
        setError(result.serverError)
        return
      }

      // Check for validation errors (from Zod)
      if (result?.validationErrors) {
        const errors = Object.values(result.validationErrors).flat()
        setError(errors.join(', '))
        return
      }

      // Check for success
      if (result?.data) {
        const inviteLink = result.data.invitation?.token
          ? `${window.location.origin}/invitations/${result.data.invitation.token}`
          : null

        setSuccess(
          inviteLink
            ? `Invitation sent to ${inviteEmail}. Link: ${inviteLink}`
            : `Invitation sent to ${inviteEmail}`
        )
        setInviteEmail('')
        router.refresh()
      } else {
        // Unexpected failure (no error but no data either)
        setError('Failed to send invitation. Please try again.')
      }
    })
  }

  const handleRevokeInvitation = async (invitationId: string) => {
    setError(null)
    setSuccess(null)

    startTransition(async () => {
      const result = await revokeInvitationAction({ invitationId })

      // Check for server errors
      if (result?.serverError) {
        setError(result.serverError)
        return
      }

      // Check for validation errors
      if (result?.validationErrors) {
        const errors = Object.values(result.validationErrors).flat()
        setError(errors.join(', '))
        return
      }

      // Success
      if (result?.data) {
        setSuccess('Invitation revoked')
        router.refresh()
      } else {
        setError('Failed to revoke invitation. Please try again.')
      }
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Invitations</h1>
        <p className="text-muted-foreground">
          Manage invitations to join this organization
        </p>
      </div>

      {error && (
        <Alert variant="destructive" role="alert" aria-live="polite">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert role="status" aria-live="polite">
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Invite member</CardTitle>
          <CardDescription>
            Send an invitation to join this organization
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleInvite} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">
                  Email address <span className="text-red-500" aria-label="required">*</span>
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
                  aria-invalid={!!error}
                  aria-describedby="email-help"
                />
                <p id="email-help" className="text-xs text-muted-foreground">
                  User will receive an invitation at this email address
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">
                  Role <span className="text-red-500" aria-label="required">*</span>
                </Label>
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
              </div>
            </div>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <Mail className="mr-2 h-4 w-4" />
              Send invitation
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pending invitations</CardTitle>
          <CardDescription>
            Manage pending invitations to this organization
          </CardDescription>
        </CardHeader>
        <CardContent>
          {invitations.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No pending invitations
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Sent</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead className="w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invitations.map((invitation) => (
                  <TableRow key={invitation.id}>
                    <TableCell className="font-medium">{invitation.email}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {invitation.role.toLowerCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(invitation.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </TableCell>
                    <TableCell>
                      {new Date(invitation.expiresAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRevokeInvitation(invitation.id)}
                        disabled={isPending}
                        aria-label={`Revoke invitation for ${invitation.email}`}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

