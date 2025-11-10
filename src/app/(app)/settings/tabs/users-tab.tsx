'use client'

import { useState, useTransition } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { UserPlusIcon } from 'lucide-react'

import { Button } from '@/components/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/card'
import { Input } from '@/components/input'
import { Badge } from '@/components/badge'
import { createUser, updateUserRole } from '../actions'

interface User {
  id: string
  email: string
  name: string | null
  role: 'USER' | 'ADMIN'
  createdAt: Date
}

interface UsersTabProps {
  users: User[]
}

export default function UsersTab({ users }: UsersTabProps) {
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'USER' | 'ADMIN'>('USER')
  const [isPending, startTransition] = useTransition()

  const { execute: executeCreate, status: createStatus, result: createResult } = useAction(createUser, {
    onSuccess: () => {
      setShowCreateForm(false)
      setName('')
      setEmail('')
      setPassword('')
      setRole('USER')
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

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault()
    executeCreate({ name, email, password, role })
  }

  const handleToggleRole = (userId: string, currentRole: 'USER' | 'ADMIN') => {
    const newRole = currentRole === 'ADMIN' ? 'USER' : 'ADMIN'
    executeUpdateRole({ userId, role: newRole })
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Users</CardTitle>
              <CardDescription>Manage workspace users and their roles</CardDescription>
            </div>
            <Button onClick={() => setShowCreateForm(!showCreateForm)} className="gap-2">
              <UserPlusIcon className="h-4 w-4" />
              {showCreateForm ? 'Cancel' : 'Create User'}
            </Button>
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
                <label htmlFor="password" className="text-sm font-medium text-neutral-700">
                  Temporary Password
                </label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  required
                  disabled={createStatus === 'executing'}
                />
                <p className="mt-1 text-xs text-neutral-500">
                  User should change this password on first login
                </p>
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
              {createResult?.serverError && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {createResult.serverError}
                </div>
              )}
              <Button type="submit" disabled={createStatus === 'executing'}>
                {createStatus === 'executing' ? 'Creating...' : 'Create User'}
              </Button>
            </form>
          </CardContent>
        )}
        <CardContent className={showCreateForm ? 'border-t pt-6' : ''}>
          {users.length === 0 ? (
            <p className="text-center py-8 text-neutral-500">No users found</p>
          ) : (
            <div className="space-y-3">
              {users.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between rounded-lg border border-neutral-200 bg-neutral-50 p-4"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-neutral-900">{user.name}</p>
                      <Badge variant={user.role === 'ADMIN' ? 'default' : 'secondary'}>
                        {user.role}
                      </Badge>
                    </div>
                    <p className="text-sm text-neutral-600">{user.email}</p>
                    <p className="text-xs text-neutral-500">
                      Joined {new Date(user.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggleRole(user.id, user.role)}
                    disabled={isPending}
                  >
                    {user.role === 'ADMIN' ? 'Make User' : 'Make Admin'}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
