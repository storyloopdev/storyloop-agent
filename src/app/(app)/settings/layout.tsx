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
    <div className="flex-1 bg-neutral-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex w-full flex-col gap-8 py-8 lg:flex-row">
          <aside className="w-full lg:w-60 lg:shrink-0">
            <div className="lg:sticky lg:top-24 lg:border-r lg:border-neutral-200 lg:pr-6">
              <SideNav groups={navGroups} />
            </div>
          </aside>
          <main className="flex-1 min-w-0">{children}</main>
        </div>
      </div>
    </div>
  )
}
