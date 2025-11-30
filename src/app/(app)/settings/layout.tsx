import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { SettingsSidebar } from './_components/settings-sidebar'
import { adminNavConfig, memberNavConfig } from './_config/nav-config'
import { requireAuth } from '@/lib/auth/guards'
import { WorkspacePermissions } from '@/lib/permissions'

export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireAuth()

  const userIsWorkspaceAdmin = WorkspacePermissions.isAdmin(session.workspaceRole)
  const navGroups = userIsWorkspaceAdmin ? adminNavConfig : memberNavConfig

  return (
    <SidebarProvider
      className="mx-auto h-[calc(100vh-3.5rem)] min-h-0 max-w-7xl overflow-hidden px-4 sm:px-6 lg:px-8"
    >
      {/* Sidebar: shrink-0 prevents shrinking, fills container height */}
      <SettingsSidebar groups={navGroups} />
      {/* Content: overflow-y-auto allows only this area to scroll */}
      <SidebarInset className="min-w-0 flex-1 overflow-y-auto">
        <main className="py-8">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}
