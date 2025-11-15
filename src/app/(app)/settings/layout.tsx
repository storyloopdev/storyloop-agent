import { SideNav } from '@/components/layout/side-nav'
import { requireAuth } from '@/lib/auth/guards'
import { OrgPermissions } from '@/lib/permissions'

const adminNavGroups = [
  {
    title: 'Configuration',
    items: [{ href: '/settings/ado', label: 'Azure DevOps' }],
  },
  {
    title: 'Management',
    items: [
      { href: '/settings/agents', label: 'Agents' },
      { href: '/settings/organization', label: 'Organization' },
      { href: '/settings/invitations', label: 'Invitations' },
      { href: '/settings/users', label: 'Users' },
    ],
  },
]

const memberNavGroups = [
  {
    items: [{ href: '/settings/organization', label: 'Organization' }],
  },
]

export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireAuth()

  const userIsOrgAdmin = OrgPermissions.isAdmin(session.organizationRole)
  const navGroups = userIsOrgAdmin ? adminNavGroups : memberNavGroups

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-neutral-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex w-full flex-col gap-8 py-8 lg:flex-row">
          <aside className="w-full lg:w-60 lg:shrink-0 lg:pr-6 lg:relative lg:before:content-[''] lg:before:absolute lg:before:right-0 lg:before:top-[calc(-2rem-3.5rem)] lg:before:-bottom-8 lg:before:w-px lg:before:bg-neutral-200">
            <div className="lg:sticky lg:top-[calc(3.5rem+2rem)]">
              <SideNav groups={navGroups} />
            </div>
          </aside>
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>
    </div>
  )
}
