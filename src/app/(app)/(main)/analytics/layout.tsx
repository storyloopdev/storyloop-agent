import { Suspense } from 'react'
import {
  SidebarProvider,
  SidebarInset,
  Sidebar,
} from '@/components/sidebar'
import { requireAuth } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { getUserRoleInWorkspace } from '@/lib/db/queries/workspaces'
import { AnalyticsSidebar } from './_components/analytics-sidebar'

export default async function AnalyticsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Get user session and workspace context for role-based nav
  const session = await requireAuth()
  const workspaceId = await getCurrentWorkspaceId()

  // Check if user is admin in current workspace
  let isAdmin = false
  if (workspaceId) {
    const role = await getUserRoleInWorkspace(session.user.id, workspaceId)
    isAdmin = role === 'ADMIN' || role === 'OWNER'
  }

  return (
    <SidebarProvider
      defaultOpen={true}
      style={{ '--sidebar-width': '18rem' } as React.CSSProperties}
    >
      {/* Main content area */}
      <SidebarInset className="flex flex-1 flex-col p-6 bg-transparent">
        {children}
      </SidebarInset>

      {/* Right-docked sidebar */}
      <Sidebar side="right" className="border-l border-border/40">
        <Suspense fallback={null}>
          <AnalyticsSidebar isAdmin={isAdmin} />
        </Suspense>
      </Sidebar>
    </SidebarProvider>
  )
}
