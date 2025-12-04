/**
 * InvitationsList - Server Component
 *
 * Renders the pending invitations table. This is a pure server component
 * with client islands for interactive actions only.
 */

import { SettingsCard } from '@/app/(app)/settings/_components/settings-card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/table'
import { Badge } from '@/components/badge'
import { Mail, Clock } from 'lucide-react'
import { InvitationActions } from './invitation-actions'

interface Invitation {
  id: string
  email: string
  role: string
  status: string
  createdAt: string
  expiresAt: string
  token?: string
  acceptedAt?: string | null
  acceptedBy?: string | null
}

interface InvitationsListProps {
  invitations: Invitation[]
}

/**
 * Format relative time until expiry
 */
function formatExpiryTime(expiresAt: string): {
  text: string
  variant: 'default' | 'secondary' | 'destructive'
  isExpired: boolean
} {
  const now = new Date()
  const expiry = new Date(expiresAt)
  const diffMs = expiry.getTime() - now.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffMinutes = Math.floor(diffMs / (1000 * 60))

  if (diffMs < 0) {
    return { text: 'Expired', variant: 'destructive', isExpired: true }
  }

  if (diffDays > 1) {
    return { text: `${diffDays} days`, variant: 'default', isExpired: false }
  }
  if (diffDays === 1) {
    return { text: 'Tomorrow', variant: 'secondary', isExpired: false }
  }
  if (diffHours > 1) {
    return { text: `${diffHours} hours`, variant: 'secondary', isExpired: false }
  }
  if (diffMinutes > 0) {
    return { text: `${diffMinutes} min`, variant: 'destructive', isExpired: false }
  }
  return { text: 'Soon', variant: 'destructive', isExpired: false }
}

export function InvitationsList({ invitations }: InvitationsListProps) {
  if (invitations.length === 0) {
    return (
      <SettingsCard>
        <div className="text-center py-8">
          <Mail className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
          <p className="text-sm font-medium text-foreground mb-1">No pending invitations</p>
          <p className="text-sm text-muted-foreground">
            Invitations you send will appear here
          </p>
        </div>
      </SettingsCard>
    )
  }

  return (
    <SettingsCard className="p-0 overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Email</TableHead>
            <TableHead scope="col">Role</TableHead>
            <TableHead scope="col">Status</TableHead>
            <TableHead scope="col">Expires</TableHead>
            <TableHead scope="col" className="w-[50px]">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invitations.map((invitation) => {
            const expiryInfo = formatExpiryTime(invitation.expiresAt)

            return (
              <TableRow key={invitation.id}>
                <TableCell className="font-medium">{invitation.email}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="capitalize font-normal">
                    {invitation.role.toLowerCase()}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={expiryInfo.isExpired ? 'solid' : 'default'}
                    className="capitalize font-normal"
                  >
                    {expiryInfo.isExpired ? 'Expired' : invitation.status.toLowerCase()}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                    <span
                      className={`text-sm ${
                        expiryInfo.variant === 'destructive'
                          ? 'text-red-600 font-medium'
                          : expiryInfo.variant === 'secondary'
                            ? 'text-amber-600 font-medium'
                            : 'text-muted-foreground'
                      }`}
                    >
                      {expiryInfo.text}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <InvitationActions
                    invitationId={invitation.id}
                    email={invitation.email}
                    token={invitation.token}
                    isExpired={expiryInfo.isExpired}
                  />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </SettingsCard>
  )
}
