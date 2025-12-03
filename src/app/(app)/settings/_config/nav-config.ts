// Icon names as strings - mapped to components in settings-sidebar.tsx
export type IconName = 'settings' | 'server' | 'key' | 'bot' | 'users' | 'building' | 'mail' | 'cog'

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
          { href: '/settings/ado/connection', label: 'Connection' },
          { href: '/settings/ado/scope', label: 'Scope' },
          { href: '/settings/ado/fields', label: 'Review' },
        ],
      },
      {
        href: '/settings/openai',
        label: 'Azure OpenAI',
        icon: 'server',
        children: [
          { href: '/settings/openai/connection', label: 'Connection' },
        ],
      },
    ],
  },
  {
    title: 'Management',
    items: [
      {
        href: '/settings/workspace',
        label: 'Workspace',
        icon: 'building',
        children: [
          { href: '/settings/workspace/general', label: 'General' },
        ],
      },
      {
        href: '/settings/agents',
        label: 'Agents',
        icon: 'bot',
        children: [
          { href: '/settings/agents/dashboard', label: 'Dashboard' },
          { href: '/settings/agents/install', label: 'Installation' },
          { href: '/settings/agents/configuration', label: 'Configuration' },
          { href: '/settings/agents/actions', label: 'Actions' },
          { href: '/settings/agents/logs', label: 'Logs' },
        ],
      },
      {
        href: '/settings/workers',
        label: 'Workers',
        icon: 'cog',
        children: [
          { href: '/settings/workers/configuration', label: 'Configuration' },
          { href: '/settings/workers/exclusions', label: 'Exclusions' },
          { href: '/settings/workers/actions', label: 'Actions' },
        ],
      },
      { href: '/settings/api-keys', label: 'API Keys', icon: 'key' },
      { href: '/settings/invitations', label: 'Invitations', icon: 'mail' },
      { href: '/settings/users', label: 'Users', icon: 'users' },
    ],
  },
]

export const memberNavConfig: NavGroup[] = [
  {
    title: 'Settings',
    items: [
      {
        href: '/settings/workspace',
        label: 'Workspace',
        icon: 'building',
        children: [
          { href: '/settings/workspace/general', label: 'General' },
        ],
      },
    ],
  },
]
