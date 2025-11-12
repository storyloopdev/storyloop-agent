import { SideNav } from '@/components/layout/side-nav'
import { requireAuth } from '@/lib/auth/guards'

const adminNavGroups = [
  {
    title: 'Configuration',
    items: [{ href: '/settings/ado', label: 'Azure DevOps' }],
  },
  {
    title: 'Management',
    items: [
      { href: '/settings/agents', label: 'Agents' },
      { href: '/settings/users', label: 'Users' },
    ],
  },
]

const userNavGroups = [
  {
    items: [{ href: '/settings/ado', label: 'Azure DevOps' }],
  },
]

export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireAuth()

  const isAdmin = session.role === 'ADMIN'
  const navGroups = isAdmin ? adminNavGroups : userNavGroups

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-neutral-50">
      <div className="flex w-full flex-col gap-8 px-6 py-8 lg:flex-row lg:px-8">
        <aside className="lg:w-60 lg:shrink-0 lg:pr-6 lg:relative lg:before:content-[''] lg:before:absolute lg:before:right-0 lg:before:top-[calc(-2rem-3.5rem)] lg:before:-bottom-8 lg:before:w-px lg:before:bg-neutral-200">
          <div className="lg:sticky lg:top-[calc(3.5rem+2rem)]">
            <SideNav groups={navGroups} />
          </div>
        </aside>
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  )
}
