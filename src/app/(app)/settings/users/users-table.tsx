'use client'

import { useState, useTransition, useOptimistic } from 'react'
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/dropdown-menu'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/sheet'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/dialog'
import { Badge } from '@/components/badge'
import { MoreVertical, UserX, User as UserIcon, AlertTriangle } from 'lucide-react'
import { notify } from '@/components/notification'
import {
  updateMemberRoleAction,
  removeMemberAction,
} from '@/app/(app)/workspaces/actions'
import { WorkspacePermissions, type WorkspaceRole } from '@/lib/permissions'

interface Member {
  userId: string
  email: string
  name: string
  role: WorkspaceRole
  joinedAt: string
}

interface UsersTableProps {
  initialMembers: Member[]
  currentUserId: string
  currentUserRole: WorkspaceRole
}

export function UsersTable({ initialMembers, currentUserId, currentUserRole }: UsersTableProps) {
  const [isPending, startTransition] = useTransition()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [selectedMember, setSelectedMember] = useState<Member | null>(null)
  const [memberToDelete, setMemberToDelete] = useState<Member | null>(null)
  const [selectedRole, setSelectedRole] = useState<'MEMBER' | 'ADMIN'>('MEMBER')
  const router = useRouter()

  // Use useOptimistic for automatic optimistic updates
  const [optimisticMembers, updateOptimisticMembers] = useOptimistic(
    initialMembers,
    (state, { userId, role }: { userId: string; role: 'MEMBER' | 'ADMIN' }) => {
      return state.map(m => m.userId === userId ? { ...m, role } : m)
    }
  )

  const handleOpenRoleSheet = (member: Member) => {
    setSelectedMember(member)
    setSelectedRole(member.role === 'OWNER' ? 'ADMIN' : member.role as 'MEMBER' | 'ADMIN')
    setSheetOpen(true)
  }

  const handleSaveRole = async () => {
    if (!selectedMember) return

    startTransition(async () => {
      try {
        // Optimistically update UI
        updateOptimisticMembers({ userId: selectedMember.userId, role: selectedRole })

        const result = await updateMemberRoleAction({
          userId: selectedMember.userId,
          role: selectedRole
        })

        if (result?.serverError) {
          notify.error(result.serverError)
          return
        }

        notify.success(`${selectedMember.name}'s role updated to ${selectedRole === 'ADMIN' ? 'Admin' : 'Member'}`)
        setSheetOpen(false)
        router.refresh()
      } catch (err) {
        notify.error(err instanceof Error ? err.message : 'Failed to update role')
      }
    })
  }

  const handleOpenDeleteDialog = (member: Member) => {
    setMemberToDelete(member)
    setDeleteDialogOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!memberToDelete) return

    startTransition(async () => {
      try {
        const result = await removeMemberAction({ userId: memberToDelete.userId })

        if (result?.serverError) {
          notify.error(result.serverError)
          return
        }

        notify.success(`${memberToDelete.name} removed from workspace`)
        setDeleteDialogOpen(false)
        setMemberToDelete(null)
        router.refresh()
      } catch (err) {
        notify.error(err instanceof Error ? err.message : 'Failed to remove member')
      }
    })
  }

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold text-neutral-900">Users</h1>
        <p className="text-sm text-neutral-500">
          Manage workspace members and their access levels.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Workspace members</CardTitle>
          <CardDescription>View and manage who has access to this workspace.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Name</TableHead>
                <TableHead scope="col">Email</TableHead>
                <TableHead scope="col">Role</TableHead>
                <TableHead scope="col">Joined</TableHead>
                <TableHead scope="col" className="w-[50px]">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {optimisticMembers.map((member) => {
                const isCurrentUser = member.userId === currentUserId
                const isOwner = WorkspacePermissions.isOwner(member.role)
                const canChangeRole =
                  !isCurrentUser &&
                  !isOwner &&
                  (
                    WorkspacePermissions.isOwner(currentUserRole) ||
                    (WorkspacePermissions.isAdmin(currentUserRole) && member.role === 'MEMBER')
                  )
                const canRemove =
                  !isCurrentUser &&
                  !isOwner &&
                  (
                    WorkspacePermissions.isOwner(currentUserRole) ||
                    (WorkspacePermissions.isAdmin(currentUserRole) && member.role === 'MEMBER')
                  )

                return (
                  <TableRow key={member.userId}>
                    <TableCell className="font-medium">{member.name}</TableCell>
                    <TableCell>{member.email}</TableCell>
                    <TableCell>
                      <Badge variant={isOwner ? 'default' : 'outline'}>
                        {isOwner ? 'Owner' : member.role === 'ADMIN' ? 'Admin' : 'Member'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(member.joinedAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </TableCell>
                    <TableCell>
                      {(canChangeRole || canRemove) && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={isPending}
                              className="h-8 w-8 p-0"
                            >
                              <MoreVertical className="h-4 w-4" />
                              <span className="sr-only">Open menu for {member.name}</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            {canChangeRole && (
                              <DropdownMenuItem
                                onClick={() => handleOpenRoleSheet(member)}
                                disabled={isPending}
                              >
                                <UserIcon className="h-4 w-4" />
                                Change access level
                              </DropdownMenuItem>
                            )}
                            {canRemove && (
                              <>
                                {canChangeRole && <DropdownMenuSeparator />}
                                <DropdownMenuItem
                                  onClick={() => handleOpenDeleteDialog(member)}
                                  disabled={isPending}
                                >
                                  <UserX className="h-4 w-4" />
                                  Remove from workspace
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Change Access Level Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Change access level</SheetTitle>
            <SheetDescription>
              Update the role for this member
            </SheetDescription>
          </SheetHeader>

          {selectedMember && (
            <div className="flex-1 space-y-6 py-6">
              {/* User Info */}
              <div className="space-y-1">
                <div className="text-sm font-medium text-neutral-900">
                  {selectedMember.name}
                </div>
                <div className="text-sm text-neutral-500">
                  {selectedMember.email}
                </div>
              </div>

              {/* Role Selection */}
              <div className="space-y-3">
                <label htmlFor="role-select" className="text-sm font-medium text-neutral-900">
                  Access level
                </label>
                <Select value={selectedRole} onValueChange={(value) => setSelectedRole(value as 'MEMBER' | 'ADMIN')}>
                  <SelectTrigger id="role-select" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MEMBER">Member</SelectItem>
                    {WorkspacePermissions.isOwner(currentUserRole) && (
                      <SelectItem value="ADMIN">Admin</SelectItem>
                    )}
                  </SelectContent>
                </Select>
                <p className="text-xs text-neutral-500">
                  {selectedRole === 'ADMIN'
                    ? 'Admins can manage members, invitations, and workspace settings.'
                    : 'Members have basic access to the workspace.'}
                </p>
              </div>
            </div>
          )}

          <SheetFooter>
            <Button
              variant="outline"
              onClick={() => setSheetOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveRole}
              disabled={isPending || !selectedMember}
            >
              {isPending ? 'Saving...' : 'Save changes'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
              <DialogTitle>Remove member</DialogTitle>
            </div>
            <DialogDescription className="pt-3">
              Are you sure you want to remove <strong>{memberToDelete?.name}</strong> from this workspace?
              They will lose access to all workspace resources immediately.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isPending}
            >
              {isPending ? 'Removing...' : 'Remove member'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

