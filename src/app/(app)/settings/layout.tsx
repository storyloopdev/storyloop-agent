import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { PageShell } from '@/components/layout'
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
        <PageShell as="main" maxWidth="narrow" className="mx-0">
          {children}
        </PageShell>
      </SidebarInset>
    </SidebarProvider>
  )
}
