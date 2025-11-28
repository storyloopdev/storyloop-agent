import { SideNav } from './_components/side-nav'
import { SidebarLayout } from '@/components/layout'
import { requireAuth } from '@/lib/auth/guards'
import { WorkspacePermissions } from '@/lib/permissions'

const adminNavGroups = [
  {
    title: 'Configuration',
    items: [
      { href: '/settings/ado', label: 'Azure DevOps' },
      { href: '/settings/openai', label: 'Azure OpenAI' },
      { href: '/settings/api-keys', label: 'API Keys' },
    ],
  },
  {
    title: 'Management',
    items: [
      { href: '/settings/agents', label: 'Agents' },
      { href: '/settings/workspace', label: 'Workspace' },
      { href: '/settings/invitations', label: 'Invitations' },
      { href: '/settings/users', label: 'Users' },
    ],
  },
]

const memberNavGroups = [
  {
    items: [{ href: '/settings/workspace', label: 'Workspace' }],
  },
]

export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireAuth()

  const userIsWorkspaceAdmin = WorkspacePermissions.isAdmin(session.workspaceRole)
  const navGroups = userIsWorkspaceAdmin ? adminNavGroups : memberNavGroups

  return (
    <SidebarLayout sidebar={<SideNav groups={navGroups} />}>
      {children}
    </SidebarLayout>
  )
}
