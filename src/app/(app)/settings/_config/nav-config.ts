// Icon names as strings - mapped to components in settings-sidebar.tsx
export type IconName = 'settings' | 'server' | 'key' | 'bot' | 'users' | 'building' | 'mail'

export interface NavItem {
  href: string
  label: string
  icon?: IconName
  showInNav?: boolean
  children?: NavItem[]
}

export interface NavGroup {
  title: string
  items: NavItem[]
}

export const adminNavConfig: NavGroup[] = [
  {
    title: 'Configuration',
    items: [
      {
        href: '/settings/ado',
        label: 'Azure DevOps',
        icon: 'settings',
        children: [
          { href: '/settings/ado#connection', label: 'Connection' },
          { href: '/settings/ado#scope', label: 'Scope' },
          { href: '/settings/ado#review-fields', label: 'Review Fields' },
          { href: '/settings/ado#metadata-fields', label: 'Metadata Fields' },
        ],
      },
      { href: '/settings/openai', label: 'Azure OpenAI', icon: 'server' },
    ],
  },
  {
    title: 'Management',
    items: [
      {
        href: '/settings/agents',
        label: 'Agents',
        icon: 'bot',
        children: [
          { href: '/settings/agents#workers', label: 'Workers' },
          { href: '/settings/agents#configuration', label: 'Configuration' },
          { href: '/settings/agents#exclusions', label: 'Exclusions' },
          { href: '/settings/agents#actions', label: 'Actions' },
          { href: '/settings/agents#logs', label: 'Logs' },
          { href: '/settings/agents/install', label: 'Installation', showInNav: false },
        ],
      },
      { href: '/settings/api-keys', label: 'API Keys', icon: 'key' },
      { href: '/settings/workspace', label: 'Workspace', icon: 'building' },
      { href: '/settings/invitations', label: 'Invitations', icon: 'mail' },
      { href: '/settings/users', label: 'Users', icon: 'users' },
    ],
  },
]

export const memberNavConfig: NavGroup[] = [
  {
    title: 'Settings',
    items: [
      { href: '/settings/workspace', label: 'Workspace', icon: 'building' },
    ],
  },
]
