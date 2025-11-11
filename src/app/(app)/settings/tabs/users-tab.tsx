'use client'

import { useState, useTransition } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { UserPlusIcon, MoreVerticalIcon, ShieldIcon, TrashIcon, ChevronLeftIcon, ChevronRightIcon, MailIcon } from 'lucide-react'

import { Button } from '@/components/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/card'
import { Input } from '@/components/input'
import { Badge } from '@/components/badge'
import { MemberCounter } from '@/components/member-counter'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/dropdown-menu'
import { createUser, updateUserRole, deleteUser } from '../actions'

/**
 * Format a date as relative time (e.g., "2 hours ago", "3 days ago")
 */
function formatRelativeTime(date: Date | null): string {
  if (!date) return 'Never'

  const now = new Date()
  const diffMs = now.getTime() - new Date(date).getTime()
  const diffSeconds = Math.floor(diffMs / 1000)
  const diffMinutes = Math.floor(diffSeconds / 60)
  const diffHours = Math.floor(diffMinutes / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSeconds < 60) return 'Just now'
  if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes === 1 ? '' : 's'} ago`
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`
  if (diffDays < 30) return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`

  return new Date(date).toLocaleDateString()
}

/**
 * Get the toggle role action label based on current role
 */
function getToggleRoleLabel(currentRole: 'USER' | 'ADMIN'): string {
  return currentRole === 'ADMIN' ? 'Make user' : 'Make admin'
}

interface User {
  id: string
  username: string
  email: string
  name: string | null
  role: 'USER' | 'ADMIN'
  emailVerified: boolean
  lastActiveAt: Date | null
  isActive: boolean
  createdAt: Date
}

interface UsersTabProps {
  users: User[]
}

export default function UsersTab({ users }: UsersTabProps) {
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'USER' | 'ADMIN'>('USER')
  const [isPending, startTransition] = useTransition()
  const [currentPage, setCurrentPage] = useState(1)

  // Pagination constants
  const ITEMS_PER_PAGE = 10
  const totalPages = Math.ceil(users.length / ITEMS_PER_PAGE)
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE
  const endIndex = startIndex + ITEMS_PER_PAGE
  const paginatedUsers = users.slice(startIndex, endIndex)

  const { execute: executeCreate, status: createStatus, result: createResult } = useAction(createUser, {
    onSuccess: () => {
      setShowCreateForm(false)
      setName('')
      setUsername('')
      setEmail('')
      setRole('USER')
      setCurrentPage(1) // Reset to first page
      startTransition(() => {
        window.location.reload()
      })
    },
  })

  const { execute: executeUpdateRole } = useAction(updateUserRole, {
    onSuccess: () => {
      startTransition(() => {
        window.location.reload()
      })
    },
  })

  const { execute: executeDelete } = useAction(deleteUser, {
    onSuccess: () => {
      startTransition(() => {
        window.location.reload()
      })
    },
  })

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault()
    executeCreate({ name, username, email, role })
  }

  const handleToggleRole = (userId: string, currentRole: 'USER' | 'ADMIN') => {
    const newRole = currentRole === 'ADMIN' ? 'USER' : 'ADMIN'
    executeUpdateRole({ userId, role: newRole })
  }

  const handleDeleteUser = (userId: string, userName: string) => {
    if (window.confirm(`Are you sure you want to delete ${userName}? This action cannot be undone.`)) {
      executeDelete({ userId })
    }
  }

  const handlePreviousPage = () => {
    setCurrentPage((prev) => Math.max(1, prev - 1))
  }

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(totalPages, prev + 1))
  }

  return (
    <div className="w-full">
      <Card className="w-full">
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2 flex-1 min-w-0">
              <div className="flex items-center gap-3">
                <CardTitle>Users</CardTitle>
                <MemberCounter count={users.length} />
              </div>
              <CardDescription>
                Manage workspace users and their roles
              </CardDescription>
            </div>
            <div className="shrink-0">
              <Button 
                onClick={() => setShowCreateForm(!showCreateForm)} 
                variant={showCreateForm ? 'outline' : 'default'}
                className="gap-2"
              >
                <UserPlusIcon className="h-4 w-4" />
                {showCreateForm ? 'Cancel' : 'Create user'}
              </Button>
            </div>
          </div>
        </CardHeader>
        {showCreateForm && (
          <CardContent className="border-t">
            <form onSubmit={handleCreateUser} className="space-y-4 pt-4">
              <div>
                <label htmlFor="name" className="text-sm font-medium text-neutral-700">
                  Name
                </label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  required
                  disabled={createStatus === 'executing'}
                />
              </div>
              <div>
                <label htmlFor="username" className="text-sm font-medium text-neutral-700">
                  Username
                </label>
                <Input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="johndoe"
                  required
                  disabled={createStatus === 'executing'}
                />
                <p className="mt-1 text-xs text-neutral-500">
                  Letters, numbers, underscores, and hyphens only
                </p>
              </div>
              <div>
                <label htmlFor="email" className="text-sm font-medium text-neutral-700">
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="john@example.com"
                  required
                  disabled={createStatus === 'executing'}
                />
              </div>
              <div>
                <label htmlFor="role" className="text-sm font-medium text-neutral-700">
                  Role
                </label>
                <select
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'USER' | 'ADMIN')}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  disabled={createStatus === 'executing'}
                >
                  <option value="USER">User</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
              <div className="rounded-md border border-blue-200 bg-blue-50 p-3">
                <div className="flex items-start gap-2">
                  <MailIcon className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-blue-900">Invitation Email</p>
                    <p className="text-xs text-blue-700">
                      The user will receive an email invitation to set their password and activate their account. The invitation link is valid for 7 days.
                    </p>
                  </div>
                </div>
              </div>
              {createResult?.serverError && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {createResult.serverError}
                </div>
              )}
              <div className="flex items-center justify-end pt-2">
                <Button type="submit" disabled={createStatus === 'executing'}>
                  {createStatus === 'executing' ? 'Creating...' : 'Create user'}
                </Button>
              </div>
            </form>
          </CardContent>
        )}
        <CardContent className={showCreateForm ? 'border-t pt-6' : ''}>
          {users.length === 0 ? (
            <p className="text-center py-8 text-neutral-500">No users found</p>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="w-full border-collapse min-w-full">
                <thead>
                  <tr className="border-b border-neutral-200">
                    <th className="text-left py-3 px-4 text-sm font-medium text-neutral-700 whitespace-nowrap">Name</th>
                    <th className="hidden md:table-cell text-left py-3 px-4 text-sm font-medium text-neutral-700 whitespace-nowrap">Username</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-neutral-700 whitespace-nowrap">Email</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-neutral-700 whitespace-nowrap">Role</th>
                    <th className="hidden md:table-cell text-left py-3 px-4 text-sm font-medium text-neutral-700 whitespace-nowrap">Status</th>
                    <th className="hidden lg:table-cell text-left py-3 px-4 text-sm font-medium text-neutral-700 whitespace-nowrap">Last Active</th>
                    <th className="hidden lg:table-cell text-left py-3 px-4 text-sm font-medium text-neutral-700 whitespace-nowrap">Joined</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-neutral-700 whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="border-b border-neutral-100 hover:bg-neutral-50 transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-medium text-neutral-900">{user.name || 'N/A'}</p>
                      </td>
                      <td className="hidden md:table-cell py-3 px-4 whitespace-nowrap">
                        <p className="text-sm text-neutral-600">@{user.username}</p>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 whitespace-nowrap">
                          <p className="text-sm text-neutral-600">{user.email}</p>
                          {user.emailVerified ? (
                            <Badge variant="default" className="bg-green-100 text-green-800 border-green-200 shrink-0">
                              Verified
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 border-yellow-200 shrink-0">
                              Pending
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <Badge variant={user.role === 'ADMIN' ? 'default' : 'secondary'}>
                          {user.role}
                        </Badge>
                      </td>
                      <td className="hidden md:table-cell py-3 px-4 whitespace-nowrap">
                        {user.isActive ? (
                          <Badge variant="default" className="bg-green-100 text-green-800 border-green-200">
                            Active
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-red-100 text-red-800 border-red-200">
                            Suspended
                          </Badge>
                        )}
                      </td>
                      <td className="hidden lg:table-cell py-3 px-4 whitespace-nowrap">
                        <p className="text-sm text-neutral-600">{formatRelativeTime(user.lastActiveAt)}</p>
                      </td>
                      <td className="hidden lg:table-cell py-3 px-4 whitespace-nowrap">
                        <p className="text-sm text-neutral-600">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon-sm" disabled={isPending} className="h-8 w-8 shrink-0">
                                <MoreVerticalIcon className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" sideOffset={4} className="z-50">
                              <DropdownMenuItem
                                onClick={() => handleToggleRole(user.id, user.role)}
                              >
                                <ShieldIcon className="h-4 w-4" />
                                {getToggleRoleLabel(user.role)}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => handleDeleteUser(user.id, user.name || user.username)}
                              >
                                <TrashIcon className="h-4 w-4" />
                                Delete user
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
        {users.length > 0 && totalPages > 1 && (
          <CardFooter className="border-t flex items-center justify-between px-6 py-4">
            <div className="text-sm text-neutral-600">
              Showing {startIndex + 1}-{Math.min(endIndex, users.length)} of {users.length}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePreviousPage}
                disabled={currentPage === 1 || isPending}
                className="gap-1"
              >
                <ChevronLeftIcon className="h-4 w-4" />
                Previous
              </Button>
              <div className="flex items-center gap-1 px-3">
                <span className="text-sm font-medium">{currentPage}</span>
                <span className="text-sm text-neutral-500">of {totalPages}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleNextPage}
                disabled={currentPage === totalPages || isPending}
                className="gap-1"
              >
                Next
                <ChevronRightIcon className="h-4 w-4" />
              </Button>
            </div>
          </CardFooter>
        )}
      </Card>
    </div>
  )
}
