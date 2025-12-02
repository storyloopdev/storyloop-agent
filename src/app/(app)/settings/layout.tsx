import { SidebarProvider, SidebarInset } from '@/components/sidebar'
import { SettingsSidebar } from './_components/settings-sidebar'
import { MobileSettingsHeader } from './_components/mobile-settings-header'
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
    <SidebarProvider className="flex">
      <SettingsSidebar groups={navGroups} />
      <SidebarInset>
        <MobileSettingsHeader />
        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-8 bg-neutral-50">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
