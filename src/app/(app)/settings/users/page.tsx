import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth/config'
import UsersTab from '../tabs/users-tab'
import { listUsers } from '../actions'

export const dynamic = 'force-dynamic'

export default async function UsersPage() {
  const session = await auth()
  const isAdmin = session?.user?.role === 'ADMIN'

  if (!isAdmin) {
    redirect('/review')
  }

  const result = await listUsers()

  return (
    <section className="bg-neutral-50">
      <div className="mx-auto max-w-2xl space-y-8 px-6 py-8">
        <header className="space-y-1">
          <h1 className="text-xl font-semibold text-neutral-900">User Management</h1>
          <p className="text-sm text-neutral-500">
            Create and manage users who can access the workspace.
          </p>
        </header>

        <UsersTab users={result.users} />
      </div>
    </section>
  )
}
