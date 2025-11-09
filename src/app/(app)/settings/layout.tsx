import { redirect } from 'next/navigation'

import { SideNav } from '@/components/layout/SideNav'
import { auth } from '@/lib/auth/config'

const adminNav = [
  { href: '/settings/ado', label: 'Azure DevOps' },
  { href: '/settings/sync', label: 'Sync' },
  { href: '/settings/agents', label: 'Agents' },
]

const userNav = [{ href: '/settings/sync', label: 'Sync' }]

export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  if (!session?.user) {
    redirect('/login')
  }

  const isAdmin = session.user.role === 'ADMIN'
  const navItems = isAdmin ? adminNav : userNav

  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-8 lg:flex-row">
        <aside className="lg:w-60 lg:shrink-0">
          <div className="lg:sticky lg:top-24">
            <SideNav items={navItems} />
          </div>
        </aside>
        <main className="flex-1">{children}</main>
      </div>
    </div>
  )
}
