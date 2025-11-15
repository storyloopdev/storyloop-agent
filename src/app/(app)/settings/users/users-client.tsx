'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/card'
import { Button } from '@/components/button'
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
import { AlertCircle, UserX } from 'lucide-react'
import {
  updateMemberRoleAction,
  removeMemberAction,
} from '@/app/(app)/organizations/actions'
import { OrgPermissions, type OrganizationRole } from '@/lib/permissions'

interface Member {
  userId: string
  email: string
  name: string
  role: OrganizationRole
  joinedAt: string
}

interface UsersClientProps {
  initialMembers: Member[]
  currentUserId: string
  currentUserRole: OrganizationRole
}

export function UsersClient({ initialMembers, currentUserId, currentUserRole }: UsersClientProps) {
  const [members, setMembers] = useState(initialMembers)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  const handleUpdateRole = async (userId: string, newRole: 'MEMBER' | 'ADMIN') => {
    setError(null)
    setSuccess(null)

    startTransition(async () => {
      try {
        await updateMemberRoleAction({ userId, role: newRole })
        setSuccess('Member role updated')
        router.refresh()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to update role')
      }
    })
  }

  const handleRemoveMember = async (userId: string) => {
    if (!confirm('Are you sure you want to remove this member?')) {
      return
    }

    setError(null)
    setSuccess(null)

    startTransition(async () => {
      try {
        await removeMemberAction({ userId })
        setSuccess('Member removed')
        router.refresh()
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to remove member')
      }
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Users</h1>
        <p className="text-muted-foreground">
          Manage organization members and their roles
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
          <CardTitle>Members</CardTitle>
          <CardDescription>
            Manage organization members and their roles
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Name</TableHead>
                <TableHead scope="col">Email</TableHead>
                <TableHead scope="col">Role</TableHead>
                <TableHead scope="col">Joined</TableHead>
                <TableHead scope="col" className="w-[100px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.userId}>
                  <TableCell className="font-medium">{member.name}</TableCell>
                  <TableCell>{member.email}</TableCell>
                  <TableCell>
                    {(() => {
                      const isCurrentUser = member.userId === currentUserId
                      const canChangeRole = 
                        !isCurrentUser && // Can't change your own role
                        !OrgPermissions.isOwner(member.role) && // Can't change owner roles
                        (
                          OrgPermissions.isOwner(currentUserRole) || // Owner can change ADMIN and MEMBER
                          (OrgPermissions.isAdmin(currentUserRole) && member.role === 'MEMBER') // Admin can change MEMBER
                        )

                      if (!canChangeRole) {
                        return (
                          <Badge variant={OrgPermissions.isOwner(member.role) ? 'default' : 'outline'}>
                            {OrgPermissions.isOwner(member.role) ? 'Owner' : 
                             member.role === 'ADMIN' ? 'Admin' : 'Member'}
                          </Badge>
                        )
                      }

                      return (
                        <Select
                          value={member.role}
                          onValueChange={(value) =>
                            handleUpdateRole(member.userId, value as 'MEMBER' | 'ADMIN')
                          }
                          disabled={isPending}
                          aria-label={`Role for ${member.name}`}
                        >
                          <SelectTrigger className="w-[120px]" aria-label={`Change role for ${member.name}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="MEMBER">Member</SelectItem>
                            {OrgPermissions.isOwner(currentUserRole) && (
                              <SelectItem value="ADMIN">Admin</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      )
                    })()}
                  </TableCell>
                  <TableCell>
                    {new Date(member.joinedAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </TableCell>
                  <TableCell>
                    {(() => {
                      const isCurrentUser = member.userId === currentUserId
                      const canRemove = 
                        !isCurrentUser && // Can't remove yourself
                        !OrgPermissions.isOwner(member.role) && // Can't remove owners
                        (
                          OrgPermissions.isOwner(currentUserRole) || // Owner can remove ADMIN and MEMBER
                          (OrgPermissions.isAdmin(currentUserRole) && member.role === 'MEMBER') // Admin can remove MEMBER
                        )

                      if (!canRemove) {
                        return null
                      }

                      return (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveMember(member.userId)}
                          disabled={isPending}
                          aria-label={`Remove ${member.name} from organization`}
                        >
                          <UserX className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      )
                    })()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

